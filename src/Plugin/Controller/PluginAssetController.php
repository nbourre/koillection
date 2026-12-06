<?php

declare(strict_types=1);

namespace App\Plugin\Controller;

use App\Plugin\PluginRegistry;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Serves the prebuilt files of a plugin's public/ folder, so plugins need no build or install step.
 */
final class PluginAssetController
{
    private const array CONTENT_TYPES = [
        'js' => 'text/javascript',
        'mjs' => 'text/javascript',
        'css' => 'text/css',
        'json' => 'application/json',
        'svg' => 'image/svg+xml',
        'png' => 'image/png',
        'jpg' => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'gif' => 'image/gif',
        'webp' => 'image/webp',
        'woff2' => 'font/woff2',
    ];

    public function __construct(
        private readonly PluginRegistry $registry,
    ) {
    }

    #[Route(path: '/plugin-assets/{id}/{path}', name: 'app_plugin_asset', requirements: ['id' => '[a-z][a-z0-9_]*', 'path' => '.+'], methods: ['GET'])]
    public function __invoke(string $id, string $path): Response
    {
        $plugin = $this->registry->get($id);
        $extension = strtolower(pathinfo($path, \PATHINFO_EXTENSION));
        if ($plugin === null || !isset(self::CONTENT_TYPES[$extension])) {
            throw new NotFoundHttpException();
        }

        $publicDir = realpath($plugin['path'] . '/public');
        $file = realpath($plugin['path'] . '/public/' . $path);
        if ($publicDir === false || $file === false || !str_starts_with($file, $publicDir . \DIRECTORY_SEPARATOR) || !is_file($file)) {
            throw new NotFoundHttpException();
        }

        $response = new BinaryFileResponse($file, Response::HTTP_OK, ['Content-Type' => self::CONTENT_TYPES[$extension]], true, null, false, true);
        $response->setPublic();
        $response->setMaxAge(86400);

        return $response;
    }
}
