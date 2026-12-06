<?php

declare(strict_types=1);

namespace App;

use App\Plugin\Loader\PluginLoader;
use App\Plugin\Loader\PluginManifest;
use Symfony\Bundle\FrameworkBundle\Kernel\MicroKernelTrait;
use Symfony\Component\Config\Resource\FileResource;
use Symfony\Component\DependencyInjection\ContainerBuilder;
use Symfony\Component\HttpKernel\Kernel as BaseKernel;
use Symfony\Component\Routing\Loader\Configurator\RoutingConfigurator;

class Kernel extends BaseKernel
{
    use MicroKernelTrait {
        registerBundles as private registerCoreBundles;
        configureRoutes as private configureCoreRoutes;
        getCacheDir as private getCoreCacheDir;
    }

    /** @var list<PluginManifest>|null */
    private ?array $plugins = null;

    #[\Override]
    public function registerBundles(): iterable
    {
        yield from $this->registerCoreBundles();

        foreach ($this->getPlugins() as $plugin) {
            yield new ($plugin->bundleClass)();
        }
    }

    /**
     * Each set of enabled plugins gets its own cache, so enabling a plugin never reuses a container built without it.
     */
    #[\Override]
    public function getCacheDir(): string
    {
        $ids = array_map(static fn (PluginManifest $plugin): string => $plugin->id, $this->getPlugins());

        return $ids === [] ? $this->getCoreCacheDir() : $this->getCoreCacheDir() . '_plugins_' . substr(sha1(implode(',', $ids)), 0, 8);
    }

    /**
     * @return list<PluginManifest>
     */
    public function getPlugins(): array
    {
        return $this->plugins ??= PluginLoader::fromEnvironment($this->getProjectDir())->load();
    }

    #[\Override]
    protected function build(ContainerBuilder $container): void
    {
        $plugins = [];
        foreach ($this->getPlugins() as $plugin) {
            $container->addResource(new FileResource($plugin->path . '/' . PluginManifest::FILENAME));
            $plugins[$plugin->id] = [
                'id' => $plugin->id,
                'name' => $plugin->name,
                'version' => $plugin->version,
                'description' => $plugin->description,
                'path' => $plugin->path,
                'twig_namespace' => $plugin->getTwigNamespace(),
                'javascripts' => $plugin->javascripts,
                'stylesheets' => $plugin->stylesheets,
            ];
        }

        $container->setParameter('koillection.plugins', $plugins);
    }

    private function configureRoutes(RoutingConfigurator $routes): void
    {
        $this->configureCoreRoutes($routes);

        foreach ($this->getPlugins() as $plugin) {
            $controllerPath = $plugin->getSourcePath() . '/Controller';
            if (is_dir($controllerPath)) {
                $routes->import(['path' => $controllerPath, 'namespace' => $plugin->namespace . 'Controller'], 'attribute')
                    ->prefix('/plugins/' . $plugin->id)
                    ->namePrefix('plugin_' . $plugin->id . '_')
                ;
            }
        }
    }
}
