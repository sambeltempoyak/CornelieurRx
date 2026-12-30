// Google's sign-in button (Google Identity Services).
// Google's own script draws the button and shows its account chooser; the
// game only receives a signed ID token and passes it to the server, which is
// the one that decides whether to believe it. Nothing here is a secret.
import { CFG } from './config.js';

const SRC = 'https://accounts.google.com/gsi/client';
let loading = null;

// Google can hand its account list to the browser itself (FedCM). A window inside another app is built on the same engine but has no
// such list: every tap there is dismissed at once. Such a window names no maker, and there Google's own small window is used instead.
export const listInBrowser = (nav = globalThis.navigator) => { const b = nav?.userAgentData?.brands; return !b || !b.length || b.some(x => !/^chromium$|not.*brand/i.test(x.brand)); };

export const googleReady = () => !!CFG.googleClientId;

function script() {
  if (globalThis.google?.accounts?.id) return Promise.resolve();
  return loading ||= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = SRC; s.async = true;
    s.onload = () => (globalThis.google?.accounts?.id ? ok() : no(new Error('Google sign-in did not start.')));
    s.onerror = () => { loading = null; s.remove(); no(new Error('Could not reach Google. Check the connection.')); };
    document.head.appendChild(s);
  });
}

// Draws the button in `el`. `onToken(idToken)` runs each time someone picks an account.
export async function googleButton(el, onToken, { text = 'continue_with' } = {}) {
  if (!googleReady()) throw new Error('Google sign-in is not set up yet.');
  await script();
  const id = globalThis.google.accounts.id;
  id.initialize({
    client_id: CFG.googleClientId,
    callback: r => { if (r && r.credential) onToken(r.credential); },
    auto_select: false, cancel_on_tap_outside: true, ux_mode: 'popup', itp_support: true, use_fedcm_for_button: listInBrowser(),
  });
  el.innerHTML = '';
  id.renderButton(el, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text, logo_alignment: 'left', width: Math.min(320, Math.max(220, el.clientWidth || 280)) });
}

// On sign-out, so Google does not pick the same account again without asking.
export function googleForget() {
  try { globalThis.google?.accounts?.id?.disableAutoSelect(); } catch (e) { /* not loaded */ }
}
