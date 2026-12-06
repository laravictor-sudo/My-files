# AGENTS.md

## Project summary and core loop
Look up live prices from albion-online-data.com, find flips or profitable crafts, then log trades to track your total profit and return on investment (ROI).

## How to play / controls
Choose your server (Americas, Europe or Asia). In Market Watch, enter item IDs and fetch prices across all cities. Record your trades in Profit Ledger. In the Crafting Calculator, enter a recipe and compare profit on a normal day with profit on a bonus day.
Controls: Mouse and keyboard: click the tabs and buttons, and type item IDs and prices into the fields.

## Important files
- `/index.html` — entry point: importmap, canvas/DOM shell, script bootstrap
- `/rosebud/game-defaults.css` — project file
- `/rosebud/game-defaults.js` — game module
- `/art_direction.md` — visual direction used for generated art
- `/sound_direction.md` — audio direction used for generated sound
- `/style.css` — layout and UI styling
- `/main.js` — game bootstrap and main loop

## Assets and audio
Images: `assets/ledger-bg.webp`
Sound direction: - No music; quiet utility app - No SFX needed (data tool)
Playback note: reference media as `assets/...`; browsers start audio only after the first user gesture.

## Notes for future edits
DOM app in main.js (market, ledger and craft sections) with style.css. API: https://{region}.albion-online-data.com/api/v2/stats/prices/{ids}.json. Saved in browser storage under the keys al_ledger, al_watch and al_region.

## Final validation status
Static: 0 blocking, 14 advisory; overall clean. Runtime behavior was not checked during generation.
Finished via the `finish` tool.
