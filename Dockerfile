# Layers are ordered from the least to the most frequently changed, so that a
# code change only rebuilds the last steps instead of the whole image.

# System packages and PHP extensions: only change when this file changes.
FROM dunglas/frankenphp:php8.6 AS koillection-base

# Environment variables
ENV APP_ENV=prod
ENV PUID=1001
ENV PGID=1001
ENV USER=koillection
ENV FRANKENPHP_SERVER_NAME=":80"
ENV COMPOSER_ALLOW_SUPERUSER=1

RUN set -eux ; \
    # Add User and Group \
    addgroup --gid "$PGID" "$USER" ; \
    adduser --gecos '' --no-create-home --disabled-password --uid "$PUID" --gid "$PGID" "$USER" ; \
    # Install packages \
    apt-get update -qq ; \
    apt-get install -qqy --no-install-recommends \
    chromium \
    curl \
    libnss3 \
    nss-plugin-pem \
    ca-certificates \
    openssl \
    supervisor ; \
    # Install PHP extensions \
    install-php-extensions opcache pdo_pgsql pdo_mysql intl gd zip curl sockets mbstring ; \
    apt-get clean ; \
    rm -rf /var/lib/apt/lists/* ; \
    mkdir /run/php

# PHP dependencies and application code. Build tools stay in this stage only.
FROM koillection-base AS build-php

RUN set -eux ; \
    apt-get update -qq ; \
    apt-get install -qqy --no-install-recommends git unzip ; \
    rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer

WORKDIR /app/public

# Vendors are only reinstalled when composer.json or composer.lock change
COPY composer.json composer.lock symfony.lock ./
RUN COMPOSER_MEMORY_LIMIT=-1 composer install --no-scripts --no-autoloader --no-interaction ; \
    composer clearcache

COPY ./ /app/public

RUN set -eux ; \
    COMPOSER_MEMORY_LIMIT=-1 composer dump-autoload --classmap-authoritative ; \
    composer run-script post-install-cmd ; \
    # Dump translation files for javascript \
    php bin/console app:translations:dump ; \
    rm -rf /app/public/public/uploads ; \
    ln -s /uploads /app/public/public/uploads

# Front-end assets
FROM node:26-bookworm AS build-node

WORKDIR /app/assets

# Node modules are only reinstalled when the yarn files change
COPY ./assets/package.json ./assets/yarn.lock ./assets/.yarnrc.yml ./
COPY ./assets/.yarn ./.yarn

RUN set -eux ; \
    npm install -g corepack ; \
    corepack enable ; \
    yarn --version ; \
    yarn install

COPY ./assets/ ./
COPY --from=build-php /app/public/assets/js/translations /app/assets/js/translations

RUN yarn build

FROM koillection-base AS koillection-final

COPY --from=build-php --chown=1001:1001 /app/public /app/public
COPY --from=build-node --chown=1001:1001 /app/public/build/ /app/public/public/build/
COPY ./docker/Caddyfile /etc/caddy/Caddyfile

RUN set -eux ; \
    mkdir -p /uploads ; \
    # Set permissions \
    chown -R "$USER":0 /app/public/var /uploads /data /config ; \
    chgrp 0 /app/public /app/public/config ; \
    chmod -R g=u /app/public/var /uploads /data /config ; \
    chmod g=u /app/public /app/public/config ; \
    chmod +x /app/public/docker/entrypoint.sh ; \
    # Add PHP config files \
    cp /app/public/docker/php.ini /usr/local/etc/php/conf.d/php.ini

VOLUME /uploads

EXPOSE 80
EXPOSE 443

WORKDIR /app/public

HEALTHCHECK CMD case "$FRANKENPHP_SERVER_NAME" in :[0-9]*) PORT="${FRANKENPHP_SERVER_NAME#:}" ;; *) PORT=80 ;; esac ; curl --fail "http://localhost:$PORT/" || exit 1

ENTRYPOINT ["sh", "/app/public/docker/entrypoint.sh" ]
