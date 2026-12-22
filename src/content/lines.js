// What she says on the home screen. One short line at a time.
// kind: cheer (a kind word) or fact (something true about pharmacy, with a source).
// Optional: minLevel (levels unlocked in all), pillar (wait until that pillar has begun),
// when (any, after_match, after_jog, level_up, back), mood (smile, wink, think, proud, soft, cheer).
export const LINES = [
  { id: 'l001', kind: 'cheer', text: 'One plot at a time. That is how every campus began.', mood: 'smile' },
  { id: 'l002', kind: 'cheer', text: 'You came back. I kept the kettle warm.', mood: 'soft', when: 'back' },
  { id: 'l003', kind: 'fact', text: 'The WHO sorts every medicine by the organ it acts on. That is the letter on each pill here.', mood: 'think', src: 'WHO ATC/DDD index' },
  { id: 'l004', kind: 'cheer', text: 'A short jog first? I think better after one.', mood: 'wink' },
  { id: 'l005', kind: 'fact', text: 'Chelsea Physic Garden was planted in 1673 so apprentices could learn their plants.', mood: 'think', src: 'Chelsea Physic Garden', pillar: 'rnd' },
  { id: 'l006', kind: 'cheer', text: 'Long press a building and you can move it. I like the garden near the river.', mood: 'smile' },
  { id: 'l007', kind: 'cheer', text: 'Nothing here is urgent. Choose what you are curious about.', mood: 'soft' },
  { id: 'l008', kind: 'cheer', text: 'Look how far the town has come.', mood: 'proud', minLevel: 10 },
];
