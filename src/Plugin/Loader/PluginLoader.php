<?php

declare(strict_types=1);

namespace App\Plugin\Loader;

/**
 * Finds the enabled plugins and makes their classes loadable.
 *
 * Plugins live in plugins/<id>/ with a koillection-plugin.json manifest. Only the ids listed in the
 * KOILLECTION_PLUGINS environment variable (comma separated) are loaded, so an installed plugin does
 * nothing until it is enabled.
 *
 * The Docker image is built with composer's --classmap-authoritative and has no composer at runtime,
 * hence the PSR-4 autoloader registered here for each plugin.
 */
final class PluginLoader
{
    public const string ENABLED_ENV = 'KOILLECTION_PLUGINS';

    public const string DIRECTORY_ENV = 'KOILLECTION_PLUGINS_DIR';

    /** @var array<string, true> */
    private static array $registeredAutoloaders = [];

    /**
     * @param list<string> $enabledIds
     */
    public function __construct(
        private readonly string $directory,
        private readonly array $enabledIds,
    ) {
    }

    public static function fromEnvironment(string $projectDir): self
    {
        $directory = self::env(self::DIRECTORY_ENV) ?? 'plugins';
        if (!str_starts_with($directory, '/')) {
            $directory = $projectDir . '/' . $directory;
        }

        $enabled = array_values(array_unique(array_filter(array_map(trim(...), explode(',', self::env(self::ENABLED_ENV) ?? '')))));

        return new self($directory, $enabled);
    }

    public function getDirectory(): string
    {
        return $this->directory;
    }

    /**
     * @return list<string>
     */
    public function getEnabledIds(): array
    {
        return $this->enabledIds;
    }

    /**
     * @return list<PluginManifest>
     */
    public function load(): array
    {
        $plugins = [];
        foreach ($this->enabledIds as $id) {
            $file = $this->directory . '/' . $id . '/' . PluginManifest::FILENAME;
            if (!is_file($file)) {
                throw new InvalidPluginException(\sprintf('The plugin "%s" is enabled in %s but %s does not exist.', $id, self::ENABLED_ENV, $file));
            }

            $manifest = PluginManifest::fromFile($file);
            $this->registerAutoloader($manifest);

            if (!class_exists($manifest->bundleClass)) {
                throw new InvalidPluginException(\sprintf('The plugin "%s" declares the bundle class "%s", which was not found in %s.', $id, $manifest->bundleClass, $manifest->getSourcePath()));
            }

            $plugins[] = $manifest;
        }

        return $plugins;
    }

    private function registerAutoloader(PluginManifest $manifest): void
    {
        $key = $manifest->namespace . '|' . $manifest->getSourcePath();
        if (isset(self::$registeredAutoloaders[$key])) {
            return;
        }

        $namespace = $manifest->namespace;
        $sourcePath = $manifest->getSourcePath();
        spl_autoload_register(static function (string $class) use ($namespace, $sourcePath): void {
            if (!str_starts_with($class, $namespace)) {
                return;
            }

            $file = $sourcePath . '/' . str_replace('\\', '/', substr($class, \strlen($namespace))) . '.php';
            if (is_file($file)) {
                require $file;
            }
        });

        self::$registeredAutoloaders[$key] = true;
    }

    private static function env(string $name): ?string
    {
        $value = $_SERVER[$name] ?? $_ENV[$name] ?? getenv($name);

        return \is_string($value) && trim($value) !== '' ? trim($value) : null;
    }
}
