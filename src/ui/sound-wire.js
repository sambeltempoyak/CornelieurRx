// Where the game's own events meet the sounds, so the screens need few calls
// of their own: what the store announces is heard from here.
import { S, on } from '../core/store.js';
import { initSound, sfx, music } from './sound.js';

export function wireSound() {
  initSound();
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-mtab], .cards button')) sfx('page'); }, true);
  let coins = S.coins, purse = S.purse;
  on(what => {
    const spent = S.coins < coins || S.purse < purse; coins = S.coins; purse = S.purse;
    if (what === 'upgrade') sfx('build');
    else if (what === 'title') setTimeout(() => sfx('title'), 650);
    else if (what === 'wardrobe') sfx(spent ? 'buy' : 'wear');
    else if (what === 'plots') sfx('drop');
    else if (what === 'gain') setTimeout(() => sfx('coins'), 700); // a shift or a jog paid out
  });
}
// Called on every change of screen. Home, mansion and counter share one piece
// of music that only changes its manner; the jog picks the pace up.
export function screenSound(name) { music(name); }
