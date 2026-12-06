<?php

declare(strict_types=1);

namespace App\Plugin\Twig;

use App\Entity\Collection;
use App\Entity\Item;
use App\Plugin\Mapper\ViewMapper;
use App\Plugin\PluginRegistry;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Twig\Attribute\AsTwigFunction;
use Twig\Environment;

/**
 * Twig functions that let enabled plugins add their assets and content to the core pages.
 */
final readonly class PluginExtension
{
    public function __construct(
        private PluginRegistry $registry,
        private UrlGeneratorInterface $urlGenerator,
        private ViewMapper $viewMapper,
    ) {
    }

    /**
     * Stylesheets and ES modules declared in the manifests of the enabled plugins.
     */
    #[AsTwigFunction('plugin_assets', isSafe: ['html'])]
    public function assets(): string
    {
        $html = '';
        foreach ($this->registry->all() as $plugin) {
            foreach ($plugin['stylesheets'] as $path) {
                $html .= \sprintf('<link rel="stylesheet" href="%s">', $this->assetUrl($plugin['id'], $path, $plugin['version'])) . "\n";
            }

            foreach ($plugin['javascripts'] as $path) {
                $html .= \sprintf('<script type="module" src="%s"></script>', $this->assetUrl($plugin['id'], $path, $plugin['version'])) . "\n";
            }
        }

        return $html;
    }

    /**
     * Renders the template slots/<name>.html.twig of every enabled plugin that has one.
     * Items and collections in the context are passed to plugins as read-only views, never as entities.
     *
     * @param array<string, mixed> $context
     */
    #[AsTwigFunction('plugin_slot', needsEnvironment: true, isSafe: ['html'])]
    public function slot(Environment $twig, string $name, array $context = []): string
    {
        if ($this->registry->all() === []) {
            return '';
        }

        $context = array_map(fn (mixed $value): mixed => match (true) {
            $value instanceof Item => $this->viewMapper->item($value),
            $value instanceof Collection => $this->viewMapper->collection($value),
            default => $value,
        }, $context);

        $html = '';
        foreach ($this->registry->all() as $plugin) {
            $template = \sprintf('@%s/slots/%s.html.twig', $plugin['twig_namespace'], $name);
            if ($twig->getLoader()->exists($template)) {
                $html .= $twig->render($template, $context);
            }
        }

        return $html;
    }

    private function assetUrl(string $id, string $path, string $version): string
    {
        return $this->urlGenerator->generate('app_plugin_asset', ['id' => $id, 'path' => $path, 'v' => $version]);
    }
}
