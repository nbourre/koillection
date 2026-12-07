<?php

declare(strict_types=1);

namespace App\Tests\App\Plugin;

use App\Plugin\PluginRegistry;
use App\Tests\AppTestCase;
use App\Tests\Factory\CollectionFactory;
use App\Tests\Factory\ItemFactory;
use App\Tests\Factory\UserFactory;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Zenstruck\Foundry\Test\Factories;
use Zenstruck\Foundry\Test\ResetDatabase;

/**
 * The test suite enables the fixture plugin tests/Fixtures/plugins/hello (see phpunit.xml).
 */
class PluginLoadingTest extends AppTestCase
{
    use Factories;
    use ResetDatabase;

    private KernelBrowser $client;

    #[\Override]
    protected function setUp(): void
    {
        $this->client = static::createClient();
        $this->client->followRedirects();
    }

    public function test_enabled_plugin_is_registered(): void
    {
        // Act
        $plugin = $this->getContainer()->get(PluginRegistry::class)->get('hello');

        // Assert
        $this->assertNotNull($plugin);
        $this->assertSame('Hello', $plugin['name']);
        $this->assertSame('HelloPlugin', $plugin['twig_namespace']);
        $this->assertArrayHasKey('HelloPlugin', $this->client->getKernel()->getBundles());
    }

    public function test_plugin_controllers_are_prefixed(): void
    {
        // Arrange
        $user = UserFactory::createOne();
        $this->client->loginUser($user);

        // Act
        $this->client->request('GET', '/plugins/hello/hello');

        // Assert
        $this->assertResponseIsSuccessful();
        $this->assertSame('Hello from a plugin', $this->client->getResponse()->getContent());
    }

    public function test_plugin_assets_are_served_and_included_in_pages(): void
    {
        // Arrange
        $user = UserFactory::createOne();
        $this->client->loginUser($user);

        // Act
        $crawler = $this->client->request('GET', '/collections');

        // Assert
        $this->assertCount(1, $crawler->filter('script[type="module"][src^="/plugin-assets/hello/hello.js"]'));
        $this->assertCount(1, $crawler->filter('link[rel="stylesheet"][href^="/plugin-assets/hello/hello.css"]'));

        $this->client->request('GET', '/plugin-assets/hello/hello.js');
        $this->assertResponseIsSuccessful();
        $this->assertStringStartsWith('text/javascript', (string) $this->client->getResponse()->headers->get('Content-Type'));
    }

    public function test_plugin_assets_are_public(): void
    {
        // Act
        $this->client->request('GET', '/plugin-assets/hello/hello.css');

        // Assert
        $this->assertResponseIsSuccessful();
    }

    public function test_only_files_of_the_public_folder_are_served(): void
    {
        // Act & Assert
        $this->client->request('GET', '/plugin-assets/hello/../koillection-plugin.json');
        $this->assertResponseStatusCodeSame(404);

        $this->client->request('GET', '/plugin-assets/hello/missing.js');
        $this->assertResponseStatusCodeSame(404);

        $this->client->request('GET', '/plugin-assets/unknown/hello.js');
        $this->assertResponseStatusCodeSame(404);
    }

    public function test_plugin_slot_receives_a_view(): void
    {
        // Arrange
        $user = UserFactory::createOne();
        $this->client->loginUser($user);
        $collection = CollectionFactory::createOne(['owner' => $user]);
        $item = ItemFactory::createOne(['name' => 'Coin', 'collection' => $collection, 'owner' => $user]);

        // Act
        $crawler = $this->client->request('GET', '/items/' . $item->getId());

        // Assert
        $this->assertResponseIsSuccessful();
        $this->assertSame('Hello Coin', $crawler->filter('.hello-plugin')->text());
    }
}
