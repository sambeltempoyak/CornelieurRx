// When the game lies in the background, Android may take back the memory its pictures are painted in. Images come back by
// themselves; a canvas comes back empty, and what is painted only once (a tatami floor, the counter's tray, the sky of the
// jog) stays empty until the game is started again. So whoever paints a canvas once, or keeps a painted canvas for later,
// says here how to paint it anew:  onWake(fn).
//
// fn is called when a canvas on the page was lost and given back, when the page is taken out of the browser's drawer, and
// after a longer sleep, where a lost canvas can go unreported. It must be safe to call at any time and on any screen.
const jobs = new Set(), LONG = 45000;
let due = 0, again = 0, slept = 0, w = 0, h = 0;

export function onWake(fn) { jobs.add(fn); return () => jobs.delete(fn); }

function paint() {
  due = 0; if (document.hidden) { slept = -Infinity; return; }   // still asleep: when it wakes
  for (const fn of jobs) try { fn(); } catch (e) { console.warn('wake:', e); }
}
// Many canvases are given back one after the other: once for all of them, and once more when the last must have come.
function soon() {
  if (!due) due = setTimeout(paint, 90);
  clearTimeout(again); again = setTimeout(paint, 1300);
}
export function wireWake() {
  for (const what of ['contextrestored', 'webglcontextrestored']) document.addEventListener(what, soon, true);   // it does not bubble; caught on the way down
  window.addEventListener('pageshow', e => { if (e.persisted) soon(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { slept = Date.now(); w = innerWidth; h = innerHeight; return; }
    if (Date.now() - slept > LONG) soon();
    // the bars of the phone may have come or gone meanwhile (full screen ends when the game is left), with no word of it
    setTimeout(() => { if (w && (w !== innerWidth || h !== innerHeight)) window.dispatchEvent(new Event('resize')); w = 0; }, 350);
  });
}
