# Manual

## Coloring

| What | How |
|---|---|
| Fill an area | choose a color below, tap an area with its number |
| Fill several | hold for a moment, then drag |
| Zoom | pinch, mouse wheel, or double tap |
| Move | drag |
| Find an area that is left | the magnifier in the corner |
| See the whole picture | the four corners |
| Change the level | its name at the top; the picture then starts again |
| Back | the arrow, or Esc |

An area of another color stays empty, and the right color below jumps up for a moment. A strip at the foot of each color shows how much of it is done; finished colors disappear.

The three dots on a picture in the gallery start it again or delete it. Pictures from the library can only be started again.

## Levels (`src/levels.js`)

- **Relaxed**: thin and small areas are merged into their neighbours.
- **Balanced**: the picture as drawn, large areas are split a little.
- **Challenging**: more detail stays and large areas are cut into many pieces.

`minRadius` and `minArea` set how small an area may be, `split` how large, `img.size` how finely photos are read. After a change, pictures begun before start again, because their areas are no longer the same.

## Own photos

*From photo* scales a photo to at most 1024 points and keeps it in the browser. Nothing is uploaded. Fewer colors make a calmer picture.

## Picture Studio

Style, colors and the number of the variation decide the whole picture: the same three always give the same one, so a number can be passed on. *Keep it* puts the picture into *My pictures*, *Color it* also opens it.

A new style is one function in `src/generators.js` that returns SVG shapes in flat colors, and a line in `STYLES`; a new set of colors is a line in `PALETTES`.

## How it works

1. `engine.js` reduces the picture to its colors. A flat drawing keeps its exact colors; a photo gets the ones that fit best.
2. It smooths the edges, finds connected areas and merges those that are too small to tap.
3. Depending on the level, it cuts large areas into compact pieces.
4. Each number is placed where its area is widest. Colors are numbered from dark to light.

The same picture gives the same areas every time. Progress is therefore only the list of filled areas, in the order they were filled, which is also what *Replay* shows.

## Install

Chrome and Edge show an *Install* button. On an iPhone or iPad: *Share*, then *Add to Home Screen*. After the first start the app works without a connection.
