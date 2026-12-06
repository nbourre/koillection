<?php

declare(strict_types=1);

namespace App\Plugin;

use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * The enabled plugins, as loaded by the Kernel.
 *
 * @phpstan-type Plugin array{id: string, name: string, version: string, description: ?string, path: string, twig_namespace: string, javascripts: list<string>, stylesheets: list<string>}
 */
final readonly class PluginRegistry
{
    /**
     * @param array<string, Plugin> $plugins
     */
    public function __construct(
        #[Autowire(param: 'koillection.plugins')]
        private array $plugins,
    ) {
    }

    /**
     * @return array<string, Plugin>
     */
    public function all(): array
    {
        return $this->plugins;
    }

    /**
     * @return Plugin|null
     */
    public function get(string $id): ?array
    {
        return $this->plugins[$id] ?? null;
    }
}
