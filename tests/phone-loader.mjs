// Loads a second, separate copy of the game's core modules, so a test can hold
// two phones at once: every import inside src/ carries the phone's number on.
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  const r = await next(spec, ctx), q = (ctx.parentURL || '').match(/[?]phone=\\d+/);
  return q && r.url.includes('/src/') && !r.url.includes('?') ? { ...r, url: r.url + q[0] } : r;
}`));
export const load = async q => ({
  st: await import('../src/core/store.js' + q),
  acc: await import('../src/core/account.js' + q),
  cfg: await import('../src/core/config.js' + q),
});
