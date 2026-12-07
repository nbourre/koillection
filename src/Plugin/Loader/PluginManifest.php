<?php

declare(strict_types=1);

namespace App\Plugin\Loader;

/**
 * Content of a plugin's koillection-plugin.json, validated.
 */
final readonly class PluginManifest
{
    public const string FILENAME = 'koillection-plugin.json';

    private const string ID_PATTERN = '/^[a-z][a-z0-9_]{1,31}$/';

    /**
     * @param list<string> $javascripts paths relative to the plugin's public/ folder
     * @param list<string> $stylesheets paths relative to the plugin's public/ folder
     */
    public function __construct(
        public string $id,
        public string $name,
        public string $version,
        public ?string $description,
        public string $bundleClass,
        public string $namespace,
        public string $path,
        public array $javascripts = [],
        public array $stylesheets = [],
    ) {
    }

    public static function fromFile(string $file): self
    {
        $path = \dirname($file);

        try {
            $data = json_decode((string) file_get_contents($file), true, 512, \JSON_THROW_ON_ERROR);
        } catch (\JsonException $jsonException) {
            throw new InvalidPluginException(\sprintf('%s is not valid JSON: %s', $file, $jsonException->getMessage()), 0, $jsonException);
        }

        if (!\is_array($data)) {
            throw new InvalidPluginException(\sprintf('%s must contain a JSON object.', $file));
        }

        $id = self::string($data, 'id', $file);
        if (preg_match(self::ID_PATTERN, $id) !== 1) {
            throw new InvalidPluginException(\sprintf('%s: the id "%s" must match %s.', $file, $id, self::ID_PATTERN));
        }

        if (basename($path) !== $id) {
            throw new InvalidPluginException(\sprintf('%s: the plugin "%s" must be in a folder named "%s".', $file, $id, $id));
        }

        $namespace = trim(self::string($data, 'namespace', $file), '\\') . '\\';
        $bundleClass = ltrim(self::string($data, 'bundle', $file), '\\');
        if (!str_starts_with($bundleClass, $namespace)) {
            throw new InvalidPluginException(\sprintf('%s: the bundle class "%s" must be in the namespace "%s".', $file, $bundleClass, $namespace));
        }

        if (str_starts_with($namespace, 'App\\')) {
            throw new InvalidPluginException(\sprintf('%s: the namespace App\\ is reserved for Koillection.', $file));
        }

        $assets = $data['assets'] ?? [];

        return new self(
            id: $id,
            name: self::string($data, 'name', $file),
            version: self::string($data, 'version', $file),
            description: isset($data['description']) ? (string) $data['description'] : null,
            bundleClass: $bundleClass,
            namespace: $namespace,
            path: $path,
            javascripts: self::assets($assets['js'] ?? [], $file),
            stylesheets: self::assets($assets['css'] ?? [], $file),
        );
    }

    public function getSourcePath(): string
    {
        return $this->path . '/src';
    }

    public function getPublicPath(): string
    {
        return $this->path . '/public';
    }

    /**
     * Twig namespace of the plugin templates, as Symfony derives it from the bundle class.
     */
    public function getTwigNamespace(): string
    {
        $shortName = substr($this->bundleClass, (int) strrpos($this->bundleClass, '\\') + 1);

        return str_ends_with($shortName, 'Bundle') ? substr($shortName, 0, -6) : $shortName;
    }

    /**
     * @param array<mixed> $data
     */
    private static function string(array $data, string $key, string $file): string
    {
        if (!isset($data[$key]) || !\is_string($data[$key]) || trim($data[$key]) === '') {
            throw new InvalidPluginException(\sprintf('%s: "%s" is required.', $file, $key));
        }

        return trim($data[$key]);
    }

    /**
     * @return list<string>
     */
    private static function assets(mixed $assets, string $file): array
    {
        if (!\is_array($assets)) {
            throw new InvalidPluginException(\sprintf('%s: assets must be lists of paths.', $file));
        }

        $paths = [];
        foreach ($assets as $asset) {
            if (!\is_string($asset) || $asset === '' || str_contains($asset, '..') || str_starts_with($asset, '/')) {
                throw new InvalidPluginException(\sprintf('%s: invalid asset path "%s".', $file, get_debug_type($asset)));
            }

            $paths[] = $asset;
        }

        return $paths;
    }
}
