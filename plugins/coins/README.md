# Coins plugin

Tools for coin collections.

- **Rotate a coin in the image viewer**: open an image, then drag from the edge of the coin to rotate it clockwise or counterclockwise, for example to read a circular legend. Dragging from the centre still swipes to the next image. Double-click puts the coin back straight.

## Enable it

Add `coins` to the `KOILLECTION_PLUGINS` environment variable (comma separated), then restart the container:

```yaml
environment:
  - KOILLECTION_PLUGINS=coins
```

## Fill an item from Numista or Coins and Canada

Koillection already has configurable scrapers (Scrapers menu). This plugin ships two ready-made ones in `scrapers/`, to import with **Scrapers > Item scrapers > Import**:

- **`coinsandcanada.json`**: paste the address of a coin page, such as `https://www.coinsandcanada.com/coins-prices.php?coin=50-cents-1870&years=50-cents-1870-1901`. Fills the name, the picture, the first variety, mintage, composition, weight, diameter, edge, legends, designers and the VF-20 value in CAD. Works without this plugin enabled.
- **`numista-api.json`**: reads the official Numista API, since numista.com pages are behind a bot check.
  1. Ask Numista for a free API key: https://en.numista.com/api/
  2. After importing the scraper, edit it and add a header `Numista-API-Key` with your key (headers are not part of exported or imported scrapers).
  3. Paste the address of a Numista coin page, such as `https://fr.numista.com/catalogue/pieces11027.html` or the short form `https://fr.numista.com/11027`. With the plugin enabled, `numista.js` turns it into the API address (`https://api.numista.com/v3/types/11027?lang=fr`), keeping the page language (fr, en or es). Without the plugin, type the API address yourself.

The data labels are in French; rename them in the scraper to match the fields of your collection.
