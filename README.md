# Albion Ledger

A desktop market, crafting and profit tool for **Albion Online**.
Made by **Mystic2133** (in-game name).

- Live prices from every city (community data from albion-online-data.com)
- Crafting, Refining, Food and Potion profit calculators
- Top Crafts and Black Market margin finders
- 28-day price and sales history per item, all enchantments
- Private profit ledger saved on your own PC

> Fan-made tool. Not affiliated with Sandbox Interactive.

---

## Option 1: Just download and run (easiest)

1. Go to the **[Releases](../../releases)** page of this repository (right-hand side on GitHub).
2. Download **`Albion-Ledger.zip`** and unzip it.
3. Double-click **`Albion Ledger.exe`**. No install, no Node.js.
   (Prefer a Start menu entry? Use **`Albion Ledger Setup x.x.x.exe`** instead.)
4. If Windows shows **"Windows protected your PC"**, click **More info → Run anyway**. This appears because the app isn't code-signed. It's not a virus.

That's it. You don't need Node.js or anything else.

---

## Option 2: Run it from the source files

Use this if there's no release yet, or you want the newest version.

1. Install **Node.js LTS** from https://nodejs.org. Keep clicking *Next* with the default options.
2. On this GitHub page click the green **Code** button → **Download ZIP**, then unzip it.
   (Or, with Git: `git clone <this repo's URL>`.)
   Put the folder somewhere **outside OneDrive**, e.g. `C:\AlbionLedger`.
3. Double-click **`START HERE - Albion Ledger.bat`**.
   - First time: it installs and builds `Albion Ledger.exe` (a few minutes) and adds a desktop shortcut.
   - After that it just opens the `.exe` instantly.

### Folder layout
| File / folder | What it is |
|---|---|
| `START HERE - Albion Ledger.bat` | The only file you need to click |
| `Albion Ledger.exe` | Appears after the first build; run it directly any time |
| `index.html`, `main.js`, `themes.js`, `ui-fx.js`, `style.css`, `icon.svg` | The app itself |
| `electron-main.cjs`, `package.json` | Desktop wrapper settings |
| `tools/` | Build helpers (`Build EXE.bat`, icon + shortcut scripts) |
| `build/`, `dist/`, `node_modules/` | Created automatically while building — safe to delete |

### Rebuild the .exe
Double-click **`tools/Build EXE.bat`** (e.g. after updating the files).

---

## For the repo owner: publishing a new version

The `.github/workflows/build.yml` file makes GitHub build the `.exe` for you:

1. Raise `"version"` in `package.json` (e.g. `1.0.1`).
2. Commit and push your changes.
3. Create a tag and push it:
   ```
   git tag v1.0.1
   git push origin v1.0.1
   ```
4. Wait ~5 minutes. The `.exe` files appear on the **Releases** page automatically.

You can also open the **Actions** tab → **Build Windows app** → **Run workflow** to get a test build (download it from the run's *Artifacts*).

---

## Using the app

| Tab | What it does |
|---|---|
| Overview | Gold price (refreshes every minute), quick search, watchlist |
| Market Search | Search any item, compare cities, view 28-day history. Switch quality and enchantment at the top |
| Crafting / Refining / Food / Potion | Pick an item; ingredient prices load automatically. Enter the **station tax** shown in-game and the silver fee is calculated for you |
| Top Crafts | Most profitable crafts per category, filterable by set, item, tier and enchantment |
| Black Market | Best margins selling to Black Market buy orders, by flipping or crafting |
| Profit Ledger | Log your trades to track total profit and ROI |

- **Server:** choose Americas, Europe or Asia at the top right (Americas is the default).
- **Refresh prices:** scans every section at once and runs automatically every 5 minutes. Items that haven't changed are skipped, so repeat scans are fast.

### Station fee formula
The game charges `item value × 0.1125 × station tax ÷ 100` silver per craft. Item values come from the
[ao-bin-dumps](https://github.com/ao-data/ao-bin-dumps) game data, so you only need to type the station tax.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `npm` is not recognized | Install Node.js from nodejs.org, then **restart** your PC or terminal |
| "Cannot create symbolic link" while building | Delete `%LOCALAPPDATA%\electron-builder\Cache\winCodeSign` and try again, or enable Windows *Developer Mode* |
| Random "file in use" errors | Move the folder out of OneDrive |
| Prices show "—" | No player has uploaded data for that item/city recently. Try another server or refresh later |
