# Coins plugin

Tools for coin collections.

- **Rotate a coin in the image viewer**: open an image, then drag from the edge of the coin to rotate it clockwise or counterclockwise, for example to read a circular legend. Dragging from the centre still swipes to the next image. Double-click puts the coin back straight.

## Enable it

Add `coins` to the `KOILLECTION_PLUGINS` environment variable (comma separated), then restart the container:

```yaml
environment:
  - KOILLECTION_PLUGINS=coins
```
