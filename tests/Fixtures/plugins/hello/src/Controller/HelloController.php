<?php

declare(strict_types=1);

namespace Koillection\Plugin\Hello\Controller;

use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class HelloController
{
    #[Route(path: '/hello', name: 'hello', methods: ['GET'])]
    public function __invoke(): Response
    {
        return new Response('Hello from a plugin');
    }
}
