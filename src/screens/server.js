// Ocha > Game server: where this phone gets its content.
// Nothing is typed into code: the /exec URL is pasted here (or arrives by
// ?api= in a link, or from config.json) and kept on this phone.
import { CFG, saveConfig, forgetServer, validApi } from '../core/config.js';
import { LIVE, ping, refreshContent, forgetContent } from '../core/remote.js';
import { esc, toast, sheet, closeSheet } from '../ui/dom.js';

const where = { none: 'not set: playing on the bundled content', phone: 'saved on this phone', link: 'from the link you opened', 'config.json': 'from the site’s config.json' };

export function serverCard() {
  const live = LIVE.applied ? `content ${esc(LIVE.version)}` : 'bundled content';
  return `<div class="servercard"><div><span class="eyebrow">Game server</span>
    <b>${CFG.api ? 'Connected' : 'Offline content'}</b><span class="muted">${esc(where[CFG.source] || CFG.source)} · ${live}</span></div>
    <button class="btn small ghost" id="serverBtn">Settings</button></div>`;
}

export function openServer() {
  const el = sheet(`
    <span class="eyebrow">Game server</span>
    <h2>Where the medicines and cases come from</h2>
    <p class="muted">Paste the Apps Script web app address (it ends in <b>/exec</b>). The game checks it quietly in the background and never waits for it.</p>
    <label class="field"><span>Web app URL</span><input id="apiIn" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(CFG.api)}"></label>
    <label class="field"><span>Draft key <small>(optional: read the sheet before you publish)</small></span><input id="keyIn" type="text" autocomplete="off" spellcheck="false" value="${esc(CFG.draftKey || '')}"></label>
    <div class="servstat" id="servStat">Now: ${esc(LIVE.applied ? 'content ' + LIVE.version : 'bundled content')}${LIVE.error ? ' · last check: ' + esc(LIVE.error) : ''}</div>
    <div class="row" style="flex-wrap:wrap">
      <button class="btn" id="saveApi" style="flex:1">Save and test</button>
      <button class="btn ghost" id="pullNow" style="flex:1">Fetch content now</button>
    </div>
    <div class="row" style="flex-wrap:wrap">
      <button class="btn ghost small" id="useBundled">Use bundled content</button>
      <button class="btn ghost small" id="forget">Forget the server</button>
    </div>`);
  const stat = el.querySelector('#servStat');
  const say = t => { stat.textContent = t; };
  el.querySelector('#saveApi').onclick = async () => {
    const api = el.querySelector('#apiIn').value.trim(), key = el.querySelector('#keyIn').value.trim();
    if (!validApi(api)) { say('That does not look like an Apps Script web app address. It starts with https://script.google.com/macros/s/ and ends in /exec.'); return; }
    saveConfig({ api, draftKey: key });
    say('Saved. Asking the server…');
    try { const r = await ping(); say(`Server answered. Published content: ${r.version || 'none yet (run publish() in the script)'}.`); }
    catch (e) { say(`Saved, but the server did not answer (${e.message || e.name}). Check the deployment is set to “Anyone”.`); }
  };
  el.querySelector('#pullNow').onclick = async () => {
    if (!CFG.api) { say('Save a server address first.'); return; }
    say('Fetching…');
    const r = await refreshContent();
    if (r.error) say(`Could not fetch: ${r.error}.`);
    else if (r.updated) say(`New content ${r.version} saved. Close and reopen the game to use it.`);
    else say('This phone already has the newest content.');
  };
  el.querySelector('#useBundled').onclick = () => { forgetContent(); closeSheet(); toast('Bundled content from the next start.'); };
  el.querySelector('#forget').onclick = () => { forgetServer(); closeSheet(); toast('Server forgotten. The game plays on what it has.'); };
}
