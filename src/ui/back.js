// The phone's back button closes whatever is open (a card, her menu, a page)
// before it leaves the game. Each open thing registers one closer.
// A thing closed by its own button leaves its history entry behind as a spare,
// which the next opened thing reuses: nothing here ever calls history.back(),
// so two quick taps cannot leave the history and the screen out of step.
const stack = [];
let spare = 0, wired = false;

function wire() {
  if (wired) return; wired = true;
  window.addEventListener('popstate', () => {
    const fn = stack.pop();
    if (fn) { try { fn(); } catch (e) { console.warn(e); } } else if (spare > 0) spare--;
  });
}
// Nothing is open: she is on the town page, with no card, menu or page over it.
export const allShut = () => !stack.length;
// Register `close` for the back button. Returns a function to call when the thing closed by itself.
export function onBack(close) {
  wire();
  stack.push(close);
  if (spare > 0) spare--; else { try { history.pushState({ crx: stack.length }, ''); } catch (e) { /* not offered here */ } }
  return () => { const i = stack.lastIndexOf(close); if (i >= 0) { stack.splice(i, 1); spare++; } };
}
