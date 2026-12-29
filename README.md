# purgd website

The website of [purgd](https://github.com/purgdhq/purgd), a disk cleaner for Linux that explains before it cleans.
TypeScript and CSS, built with Vite. No framework.

```sh
npm install
npm run dev      # the site with live reload
npm run check    # types and formatting
npm run format   # formats everything
npm run build    # the finished site in dist/
```

## Where things are

| Folder         | What it does                                                                |
| -------------- | --------------------------------------------------------------------------- |
| `index.html`   | All screens and their words, from top to bottom                             |
| `src/screens/` | One folder per screen, with its pictures and styles                         |
| `src/scroll/`  | Moves the page one screen at a time: links, wheel, touchpad and finger      |
| `src/engine/`  | Draws pictures made of letters, and decides when each one is drawn          |
| `src/art/`     | The drive, the folder, the penguin and other things, as grids of characters |
| `src/data/`    | The five example items. Their words come from purgd's catalog and match it  |
| `src/styles/`  | Colors, sizes and what all screens share                                    |

## Adding a screen

1. Add a `<section class="screen chapter">` to `index.html`.
2. Make a folder in `src/screens/` with an `index.ts` that returns its pictures, and call it in `src/main.ts`.
3. Import its style sheet in `src/styles/index.css`.

A picture is a class that implements `Picture` from `src/engine/stage.ts`: `fit` adapts it to a new size, `draw` draws
one frame, and `drawStill` draws it for people who have animations turned off. `Letters` gives it a grid to draw on, and
`Pointer` tells it where the mouse or finger is.

## The terminal

`src/screens/demo/recordings.json` holds what purgd really printed on a made-up system, in a wide and in a small
terminal. Record it again when the output of purgd changes. Don't edit the words by hand.

## Credits

The four objects on the safety screen are made from the Framed Picture, Key, Hourglass Not Done and Electric Plug emoji of
[Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft, under the
[MIT License](src/art/fluent-emoji-license.txt).

The drive and the penguin are made from two photos in the public domain:
[Open hard-drive](https://commons.wikimedia.org/wiki/File:Open_hard-drive.jpg) by Zzubnik and
[Emperor Penguin 35](https://commons.wikimedia.org/wiki/File:2007_Snow-Hill-Island_Luyten-De-Hauwere-Emperor-Penguin-35.jpg)
by Denis Luyten.
