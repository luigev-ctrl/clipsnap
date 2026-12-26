# ClipSnap

Cut clips out of a video in your browser. Mark start and end, save as MP4.

**Try it:** https://luigev-ctrl.github.io/clipsnap/

1. **Open video** and pick a file.
2. Play it. Press `I` where the clip starts and `O` where it ends, or type the times.
3. Press `Enter` to add the clip. Add as many as you like.
4. **Save MP4** (or **Save all clips**). Files go to your Downloads folder.

`Space` plays or pauses, `←` `→` jump 5 seconds, `,` `.` move in small steps.

## Privacy

The video is processed on your computer and never uploaded. There is no server.

## Limits

- Needs a recent browser with WebCodecs (Chrome or Edge recommended). Which formats and codecs work depends on the browser.
- Each clip is built in memory before saving, so very long clips of large videos can fail.

## Run locally

Serve the folder with any static web server (opening `index.html` directly does not work, because it uses JavaScript modules). Tests need Node.js 18 or later:

```
node --test
```

## Credits and license

Video reading and writing is done by [Mediabunny](https://github.com/Vanilagy/mediabunny) 1.66.8, included unmodified in `vendor/` under the [Mozilla Public License 2.0](vendor/mediabunny.LICENSE). ClipSnap's own code is MIT licensed.
