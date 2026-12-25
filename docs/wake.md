# Coming back from the background

When the game is left without being closed, Android may take back the graphics memory of the page. Images return by themselves.
A canvas returns empty. Up to v1.0.1 what was painted once stayed gone until the game was started again: the tatami floor and
the sudoku tray, the counter's shelf with every pill on it, and the whole jog, which turned black.

`src/ui/wake.js` listens for canvases that were lost and given back, for a page taken out of the browser's drawer and for a
sleep of more than 45 seconds, and asks each screen to paint itself anew: `onWake(fn)`. It also tells the screens when the
phone's bars came or went meanwhile.

- Painting a canvas once, or keeping a painted one for later: register an `onWake`, and add the file to `SAFE` in
  `tests/wake.test.mjs`. What is drawn on every frame needs nothing, but the pictures it draws from may.
- Never put a canvas away on the phone without asking it first (`isContextLost()`, as `ui/town-bake.js` does): an empty tile
  would be kept for good.
- To see it happen: in Playwright, `(await browser.newBrowserCDPSession()).send('Browser.crashGpuProcess')` with the page open,
  wait three seconds, look.
