<?php

declare(strict_types=1);

namespace App\Tests\App\Plugin;

use App\Plugin\Loader\InvalidPluginException;
use App\Plugin\Loader\PluginLoader;
use App\Plugin\Loader\PluginManifest;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class PluginManifestTest extends TestCase
{
    private string $directory;

    #[\Override]
    protected function setUp(): void
    {
        $this->directory = sys_get_temp_dir() . '/koillection-plugins-' . bin2hex(random_bytes(4));
        mkdir($this->directory);
    }

    #[\Override]
    protected function tearDown(): void
    {
        exec('rm -rf ' . escapeshellarg($this->directory));
    }

    public function test_valid_manifest_is_read(): void
    {
        // Arrange
        $file = $this->writeManifest('demo', $this->manifest(['assets' => ['js' => ['demo.js'], 'css' => ['css/demo.css']]]));

        // Act
        $manifest = PluginManifest::fromFile($file);

        // Assert
        $this->assertSame('demo', $manifest->id);
        $this->assertSame('Koillection\Plugin\Demo\\', $manifest->namespace);
        $this->assertSame(['demo.js'], $manifest->javascripts);
        $this->assertSame(['css/demo.css'], $manifest->stylesheets);
        $this->assertSame('DemoPlugin', $manifest->getTwigNamespace());
    }

    /**
     * @return iterable<string, array{string, array<string, mixed>}>
     */
    public static function invalidManifests(): iterable
    {
        yield 'invalid id' => ['Demo', ['id' => 'Demo']];
        yield 'folder name differs from id' => ['other', []];
        yield 'missing name' => ['demo', ['name' => '']];
        yield 'bundle outside namespace' => ['demo', ['bundle' => 'Other\DemoPlugin']];
        yield 'core namespace' => ['demo', ['namespace' => 'App\\', 'bundle' => 'App\DemoPlugin']];
        yield 'asset outside public folder' => ['demo', ['assets' => ['js' => ['../src/Secret.php']]]];
    }

    /**
     * @param array<string, mixed> $override
     */
    #[DataProvider('invalidManifests')]
    public function test_invalid_manifest_is_rejected(string $folder, array $override): void
    {
        // Arrange
        $file = $this->writeManifest($folder, $this->manifest($override));

        // Assert
        $this->expectException(InvalidPluginException::class);

        // Act
        PluginManifest::fromFile($file);
    }

    public function test_enabling_a_missing_plugin_fails(): void
    {
        // Assert
        $this->expectException(InvalidPluginException::class);

        // Act
        new PluginLoader($this->directory, ['missing'])->load();
    }

    public function test_no_plugin_is_loaded_unless_enabled(): void
    {
        // Arrange
        $this->writeManifest('demo', $this->manifest([]));

        // Act & Assert
        $this->assertSame([], new PluginLoader($this->directory, [])->load());
    }

    /**
     * @param array<string, mixed> $override
     *
     * @return array<string, mixed>
     */
    private function manifest(array $override): array
    {
        return array_merge([
            'id' => 'demo',
            'name' => 'Demo',
            'version' => '1.0.0',
            'bundle' => 'Koillection\Plugin\Demo\DemoPlugin',
            'namespace' => 'Koillection\Plugin\Demo\\',
        ], $override);
    }

    /**
     * @param array<string, mixed> $data
     */
    private function writeManifest(string $folder, array $data): string
    {
        mkdir($this->directory . '/' . $folder);
        $file = $this->directory . '/' . $folder . '/' . PluginManifest::FILENAME;
        file_put_contents($file, json_encode($data, \JSON_THROW_ON_ERROR));

        return $file;
    }
}
