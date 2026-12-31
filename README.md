# purgd website

**[purgdhq.github.io](https://purgdhq.github.io/)**

The website of [purgd](https://github.com/purgdhq/purgd), a disk cleaner for Linux that explains before it cleans.
TypeScript and CSS, built with Vite. No framework.

```sh
npm install
npm run dev       # the site with live reload
npm run check     # types and formatting
npm run format    # formats everything
npm run build     # the finished site in dist/
npm run changelog # gets the latest changelog of purgd, and its guide for agents
```

After a release of purgd: write its highlights in `build/versions.ts`. Every deploy gets the changelog and the guide by itself.

## Credits

The four objects on the safety screen are made from the Framed Picture, Key, Hourglass Not Done and Electric Plug emoji of
[Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft, under the
[MIT License](src/art/fluent-emoji-license.txt).

The drive and the penguin are made from two photos in the public domain:
[Open hard-drive](https://commons.wikimedia.org/wiki/File:Open_hard-drive.jpg) by Zzubnik and
[Emperor Penguin 35](https://commons.wikimedia.org/wiki/File:2007_Snow-Hill-Island_Luyten-De-Hauwere-Emperor-Penguin-35.jpg)
by Denis Luyten.
