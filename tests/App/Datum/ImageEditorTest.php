<?php

declare(strict_types=1);

namespace App\Tests\App\Datum;

use App\Enum\DatumTypeEnum;
use App\Tests\AppTestCase;
use App\Tests\Factory\CollectionFactory;
use App\Tests\Factory\DatumFactory;
use App\Tests\Factory\ItemFactory;
use App\Tests\Factory\UserFactory;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Component\HttpFoundation\Request;
use Zenstruck\Foundry\Test\Factories;
use Zenstruck\Foundry\Test\ResetDatabase;

class ImageEditorTest extends AppTestCase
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

    public function test_item_form_offers_the_image_editor(): void
    {
        // Arrange
        $user = UserFactory::createOne();
        $this->client->loginUser($user);
        $collection = CollectionFactory::createOne(['owner' => $user]);
        $item = ItemFactory::createOne(['name' => 'Frieren #1', 'collection' => $collection, 'owner' => $user, 'file' => $this->createFile('png')]);
        $front = DatumFactory::createOne(['owner' => $user, 'item' => $item, 'position' => 1, 'type' => DatumTypeEnum::TYPE_IMAGE, 'label' => 'Front', 'fileImage' => $this->createFile('png')]);
        DatumFactory::createOne(['owner' => $user, 'item' => $item, 'position' => 2, 'type' => DatumTypeEnum::TYPE_SIGN, 'label' => 'Signature']);

        // Act
        $crawler = $this->client->request(Request::METHOD_GET, '/items/' . $item->getId() . '/edit');

        // Assert
        $this->assertResponseIsSuccessful();
        $editors = $crawler->filter('[data-controller~="image-editor"]');
        $this->assertCount(3, $editors);
        $this->assertCount(3, $crawler->filter('[data-controller~="image-editor"] .btn-edit-image'));
        $this->assertCount(3, $crawler->filter('[data-controller~="image-editor"] input[type="file"][data-image-editor-target="input"]'));

        // The main image and the image field point to their saved image, the empty sign field to nothing
        $urls = array_values(array_filter($editors->each(static fn ($node): ?string => $node->attr('data-image-editor-url-value'))));
        $this->assertCount(2, $urls);
        $this->assertContains(true, array_map(static fn (string $url): bool => str_ends_with($url, (string) $item->getImage()), $urls));
        $this->assertContains(true, array_map(static fn (string $url): bool => str_ends_with($url, (string) $front->getImage()), $urls));
    }

    public function test_collection_thumbnail_offers_the_image_editor(): void
    {
        // Arrange
        $user = UserFactory::createOne();
        $this->client->loginUser($user);
        $collection = CollectionFactory::createOne(['owner' => $user]);

        // Act
        $crawler = $this->client->request(Request::METHOD_GET, '/collections/' . $collection->getId() . '/edit');

        // Assert
        $this->assertResponseIsSuccessful();
        $this->assertCount(1, $crawler->filter('[data-controller~="image-editor"] input[type="file"][data-croppie-target="input"][data-image-editor-target="input"]'));
    }

    public function test_new_image_field_offers_the_image_editor(): void
    {
        // Arrange
        $user = UserFactory::createOne();
        $this->client->loginUser($user);

        // Act
        $this->client->request(Request::METHOD_GET, '/datum/' . DatumTypeEnum::TYPE_IMAGE);

        // Assert
        $this->assertResponseIsSuccessful();
        $content = json_decode((string) $this->client->getResponse()->getContent(), true);
        $this->assertStringContainsString('image-editor', $content['html']);
        $this->assertStringNotContainsString('data-image-editor-url-value', $content['html']);
    }
}
