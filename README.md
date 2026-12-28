# Cornelieur Rx

A calm pharmacy game, built as a small PWA. The source is plain modules; one script packs it for players.

Fill prescriptions on a match-3 shelf whose tiles are coloured by drug formulary class, while patients ask for real medicines. Every order feeds two purses: a foundation that builds the town, eight parts with fifteen levels each at researched prices, and her own, which buys her clothes. Buildings pay their way and spread her name, and her name brings titles.

- Play locally: `npm start`, then open http://localhost:8080/dev.html (the source). http://localhost:8080 is the packed game players get.
- After changing the source: `npm install` once, then `npm run build`, and commit `dist/`, `index.html` and `sw.js` with the change. How it is put together: `docs/build.md`.
- Test the rules: `npm test`
- Money, prices and where the numbers come from: [docs/economy.md](docs/economy.md)
- How games are saved: [docs/autosave.md](docs/autosave.md)
- Her titles, the moment she is given one, and the true stories: [docs/awards.md](docs/awards.md)
- The tools of the trade, one for every ten puzzle boards: [docs/tools.md](docs/tools.md)
- Design notes, sources and the UI asset list: [docs/design-0.3.md](docs/design-0.3.md) (earlier: [0.2](docs/design-0.2.md))
- Drive folders, the game server and loading plan: [docs/drive.md](docs/drive.md); server set-up: [apps-script/README.md](apps-script/README.md)
- Release notes: [v0.0.2](docs/v0.0.2.md), [v0.0.1](docs/v0.0.1.md)
- The first grey-box draft is kept in `drafts/draft-0.1.html`
