// Two rooms of her mansion that are pages of their own: her wardrobe (wardrobe.js) and the window seat with her soft toys (plushies.js).
// Here is only what a page needs: a way back, when to begin and when to let go. How they come in: ui/flow.js.
import { on } from '../core/store.js';
import { $ } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { dressOcha } from '../ui/ocha.js';
import { mountWardrobe, refreshWardrobe, leaveWardrobe, warmRoom } from './wardrobe.js';
import { mountPlushies, warmPlushies, dropPlushies, leavePlushies, plushHers, pickToy } from './plushies.js';

const head = (name, id) => `<header class="mhead"><button class="back" id="${id}" aria-label="Back to the town">${ICON.back || '‹'}</button><h1>${name}</h1></header>`;

export function initWardrobe(nav) {
  const scr = $('scr-wardrobe'); scr.innerHTML = `${head('Her wardrobe', 'wardBack')}<div class="mbody room" id="wardBody"></div>`;
  $('wardBack').onclick = () => nav('home');
  on(what => { if (what === 'tick' || !scr.classList.contains('on')) return; if (what === 'wardrobe') dressOcha(); refreshWardrobe(); });
  setTimeout(warmRoom, 4000);   // its picture is unpacked long before she goes there
  return { show() { mountWardrobe($('wardBody'), at => nav('shops', at)); }, hide() { leaveWardrobe(); } };
}

export function initPlushies(nav) {
  const scr = $('scr-plushies'); scr.innerHTML = `<div class="mbody bay" id="plushRoom"></div>${head('Her plushies', 'plushBack')}`;
  $('plushBack').onclick = () => nav('home');
  const room = $('plushRoom'); let made = null;
  return {
    // how: on the way in with a toy she throws, { way, toy }; without it her toys simply lie there
    show(arg, how) { made = mountPlushies(room, !how ? {} : how.way === 'still' ? { empty: true } : { without: how.toy || pickToy() || '' }); },
    ready: () => made,
    // the page stands, and the toy comes down where it went up
    async arrive({ way, toy, x }) {
      const first = toy || pickToy(); if (way === 'still') await warmPlushies(first);
      dropPlushies({ first, x: x * room.clientWidth, y: -60, vy: 420 });
    },
    // one of hers, for her to throw
    async prop() { const id = plushHers().length ? pickToy() : null; if (!id) return null; try { const { toyInHand } = await import('../ui/plush-toy.js'); return { id, toy: await toyInHand(id) }; } catch (e) { return null; } },
    hide() { leavePlushies(); room.innerHTML = ''; },
  };
}
