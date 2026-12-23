// Sews the toys away from the page, so nothing stops while she waits: gets an id, sends back its body (ui/plush-shape.js).
import { toy } from './plush-shape.js';
self.onmessage = e => { const t = toy(e.data), give = Object.values(t).filter(v => v && v.buffer).map(v => v.buffer); self.postMessage(t, give); };
