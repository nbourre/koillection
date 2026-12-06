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

class MainImageFromDatumTest extends AppTestCase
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

    public function test_item_form_offers_image_fields_as_main_image(): void
    {
        // Arrange
        $user = UserFactory::createOne();
        $this->client->loginUser($user);
        $collection = CollectionFactory::createOne(['owner' => $user]);
        $item = ItemFactory::createOne(['name' => 'Frieren #1', 'collection' => $collection, 'owner' => $user]);
        $front = DatumFactory::createOne(['owner' => $user, 'item' => $item, 'position' => 1, 'type' => DatumTypeEnum::TYPE_IMAGE, 'label' => 'Front', 'fileImage' => $this->createFile('png')]);
        DatumFactory::createOne(['owner' => $user, 'item' => $item, 'position' => 2, 'type' => DatumTypeEnum::TYPE_SIGN, 'label' => 'Signature']);
        DatumFactory::createOne(['owner' => $user, 'item' => $item, 'position' => 3, 'type' => DatumTypeEnum::TYPE_TEXT, 'label' => 'Author', 'value' => 'Abe Tsukasa']);

        // Act
        $crawler = $this->client->request(Request::METHOD_GET, '/items/' . $item->getId() . '/edit');

        // Assert
        $this->assertResponseIsSuccessful();
        $buttons = $crawler->filter('.set-main-image[data-controller="main-image"]');
        $this->assertCount(2, $buttons);
        $this->assertStringEndsWith($front->getImage(), (string) $buttons->eq(0)->attr('data-main-image-url-value'));
        $this->assertNull($buttons->eq(1)->attr('data-main-image-url-value'));
        $this->assertCount(1, $crawler->filter('form input[type="file"][name="item[file]"][data-preview-target="input"]'));
    }

    public function test_collection_form_offers_image_fields_as_thumbnail(): void
    {
        // Arrange
        $user = UserFactory::createOne();
        $this->client->loginUser($user);
        $collection = CollectionFactory::createOne(['owner' => $user]);
        DatumFactory::createOne(['owner' => $user, 'collection' => $collection, 'position' => 1, 'type' => DatumTypeEnum::TYPE_IMAGE, 'label' => 'Front', 'fileImage' => $this->createFile('png')]);

        // Act
        $crawler = $this->client->request(Request::METHOD_GET, '/collections/' . $collection->getId() . '/edit');

        // Assert
        $this->assertResponseIsSuccessful();
        $this->assertCount(1, $crawler->filter('.set-main-image[data-controller="main-image"]'));
        $this->assertCount(1, $crawler->filter('form input[type="file"][data-croppie-target="input"]'));
    }

    public function test_new_image_field_offers_main_image(): void
    {
        // Arrange
        $user = UserFactory::createOne();
        $this->client->loginUser($user);

        // Act
        $this->client->request(Request::METHOD_GET, '/datum/' . DatumTypeEnum::TYPE_IMAGE);

        // Assert
        $this->assertResponseIsSuccessful();
        $content = json_decode((string) $this->client->getResponse()->getContent(), true);
        $this->assertStringContainsString('data-controller="main-image"', $content['html']);
    }
}
