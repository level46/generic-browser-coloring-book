# Generic Browser Coloring Book

<img src="logo.svg" width="260" alt="Generic Browser Coloring Book">

Color by number in the browser, with your own photos and pictures you make yourself. In English and German.
Plain JavaScript modules, no libraries. No build step, no account, no server: pictures and progress stay in the browser.

## Start

```bash
npm start
```

Then open http://localhost:8070/color.html for the app, or http://localhost:8070 for the page about it. This needs Python 3; `npm` only calls `python3 serve.py`. Any other web server will do as well.

## What there is

- **Eleven pictures** to start with. More can be added to the repository.
- **Three levels**: *Relaxed*, *Balanced*, *Challenging*. The same picture is divided into fewer or more areas.
- **Own photos** become pictures to color, with 6 to 30 colors.
- **Picture Studio**: five styles (mandala, stained glass, kaleidoscope, landscape, tiles) in eight sets of colors and 999,999 variations each. Calculated on the device, without an AI service.
- **Finished pictures** play back in the order they were filled and can be saved as a PNG.

Everything in detail: [docs/manual.md](docs/manual.md)

## Add a picture

```bash
npm run add-picture -- fox.png "Forest Fox" 16 "Waldfuchs"
```

File, name, number of colors (6 to 30) and, if you like, the German name. It lands in `pictures/`, so only add pictures you may share. Flat drawings with few colors work best; an SVG keeps its exact colors.

## Tests

`npm test` (Node 26) checks the division into areas, the studio's pictures, the texts in both languages and the offline copy, without a screen.

## Files

| In `src/` | Task |
|---|---|
| `app.js` | gallery, coloring, photos |
| `engine.js`, `levels.js` | from a picture to numbered areas; the figures for each level |
| `painter.js` | the canvas: filling, zoom, numbers |
| `scenes.js` | ten of the pictures, drawn in code |
| `studio.js`, `generators.js` | the Picture Studio and its styles |
| `storage.js` | progress (localStorage), photos and studio pictures (IndexedDB) |
| `i18n.js` | the texts in both languages |

`index.html` is the page about the app, which itself is `color.html`; the studio is `studio.html`. `sw.js` keeps the app for offline use; raise its version with every change. The `id` in `manifest.webmanifest` tells browsers which app this is, counted from the root of the address: if you host a copy under another name, put that name there. `tools/make_logo.py` draws the logo and the icons, `tools/make_font.py` the lettering.

## Limits

- Pictures and progress stay in one browser on one device. Clearing the browser's data deletes them.
- Photos with much fine detail lose it: small areas are merged so that they can still be tapped.

## Licence

MIT, see [LICENSE](LICENSE). All pictures in the repository are drawn for this app.
