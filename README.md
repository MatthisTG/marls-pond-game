# Marl's Pond

A two-player strategy game on a 3D clay table. Gather pebbles, leaves and dew from the pond, win animals to your side, and beat whoever sits across from you.

- **Online with a friend:** choose "Online, by link" and send the link. Keep the page open while they join.
- **On one device:** pass it back and forth.
- **Against Marl:** the axolotl mage, gentle or sly.

## Controls

Left click goes in: it picks up a token or a card, or zooms in on a tray, the pond or the cards. Right click goes back: it puts the thing down, or zooms out. Escape does the same as a right click. On a touch screen, tap to go in and use the Back button.

## Run it

It is a static site with no build step. Serve the folder over http, for example `python3 -m http.server`, and open it. On GitHub Pages, publish the `main` branch from the root folder.

## Files

| Path | What it is |
| --- | --- |
| `js/logic.js`, `js/cards.js` | The rules and the card data |
| `js/ai.js` | Marl's thinking |
| `js/net.js` | The online link between two browsers |
| `js/scene.js`, `js/pieces.js`, `js/cardart.js` | The clay table, tokens, mage and card faces |
| `js/layers.js` | Draws the still table once and only the moving pieces each frame |
| `js/main.js` | Panels, input and turns |

## Credits

Sculpted with [claymation](https://github.com/fournarin/claymation) (MIT, `clay/LICENSE.txt`) and three.js. Online play uses [PeerJS](https://peerjs.com) (MIT) and its public matchmaking server. Fonts: Grandstander and Nunito (SIL OFL, `fonts/OFL.txt`).
