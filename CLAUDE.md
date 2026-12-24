# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Pixel Pomodoro is a Manifest V3 extension for Chrome, Brave and Edge: a Pomodoro timer that blocks distracting sites during focus. It is plain JavaScript, HTML and CSS. There is no build step, no `package.json`, no dependencies and no linter; the repository root is the extension.

## Commands

```
node tests/run.mjs                    # all tests, side by side
node tests/run.mjs core               # only the files whose name starts with "core" (several names are fine)
node tests/live.mjs "<browser path>"  # blocking on the real sites, in Brave, Edge or Chrome with an empty profile
python tools/build_zip.py             # store zip: dist/Pixel-Pomodoro-<version>.zip
node tools/store_images.mjs           # store pictures again, both languages (store/images); a part of a name makes only those
node tools/build_site.mjs             # home page (docs/): copies the drawing code from src/ and makes its two pictures again
```

- The tests need Playwright (resolvable with `require('playwright')`, it is not in the repo) and `openssl`. `core.test.mjs` tests pure functions and takes under a second. The other files load the real extension in Chromium through `tests/lib.mjs`, with every website answered by a local server. There is no filter for one check inside a file.
- `live.mjs` needs internet and Node 22+, and is not part of `run.mjs`.
- To try it by hand: `chrome://extensions`, Developer mode, Load unpacked, pick the repository root. Press Reload there after a change.
- The zip takes everything that is not in `SKIP_DIRS` or `SKIP_FILES` in `tools/build_zip.py`. Add new files that are not part of the extension there.
- Raise `version` in `manifest.json` before each store upload.

## Architecture

**`chrome.storage.local` is the source of truth.** `getAll()` in `src/core.js` reads `settings`, `state`, `stats` and `earned`, merged with their defaults. Every page and the service worker listen to `storage.onChanged` and repaint from it. Smaller keys (`wake`, `away`, `newLook`, `seen`, `reminded`, `recent`) are flags for one feature.

**Only `background.js` changes the timer state.** Pages send `{ to: 'bg', action, arg }`; `command()` checks the action and writes `state`, then `sync()` brings blocking rules, open tabs, alarms, badge and ticking in line with it. Settings are written directly by the pages (`ctx.save`), and the storage listener then runs `sync()`. Work that reads and then writes storage goes through `queue()` so changes never overlap.

**Time is an end timestamp, not a counter.** A running phase stores `endAt`; a paused one stores `remaining`. `offscreen.js` hosts `tick-worker.js`, which sends `tick` twice a second to move the badge and end the phase on time. The `phase` and `badge` alarms are the backup for when the browser closes that page, and `boot()` finishes a phase that ended while the browser was closed. The service worker can stop at any moment, so its variables are only caches. `sync()` clears its own two alarms by name; never use `alarms.clearAll()`, because the daily reminder has its own alarm.

**Blocking has two layers that must agree**, both built from `blockRules()` in `src/core.js`:
1. `declarativeNetRequest` rules (`netRules()`) stop the page from loading.
2. `tabs.onUpdated` and `sync()` test the address with `blockHit()` and send the tab to `blocked.html#<url>`. This also catches moves inside a page, such as from a video to a Short, which never reach the network.

The patterns in `PARTS` (Shorts, Reels) and `allowRegex()` run in both the browser's rule engine and JavaScript, so keep them simple.

**One page, four views.** `app.html` is both the popup and the full page (`?full=1`), with the view in the hash. `app.js` owns loading, tabs, toasts and dialogs, and passes a shared `ctx` to `src/v-timer.js`, `v-garden.js`, `v-settings.js` and `v-back.js`, each with `init(ctx)` once and `paint(ctx)` on every change. `options.html` only redirects to the Settings view.

**`overlay.js` stands alone.** It is a content script, so it cannot import modules: it has its own copies of the texts, defaults and clock format. Change them together with `src/core.js` and `src/i18n.js`. It is registered at run time, only after the user turns it on and grants the optional host permission.

**Pictures and sounds are code.** Every screen looks out of the same pixel window, painted in `src/scene.js`: the real time of day for focus (`dayTime()`; the tomato ripens with the session), the harvest once when a session ends (`doneAt`), evening or night for breaks (the sun follows the breath, the tea fills), sunrise for coming back. On breaks the tomato acts out one of `ACTS` (`src/core.js`): each needs an entry in `PLAY` (`src/scene.js`) and `say_`/`do_` texts, short enough for one line of the popup. `src/sprites.js` holds the sprites, `src/garden-art.js` the garden and the badges, `src/icon.js` the toolbar icon, `src/notes.js` the notification pictures (drawn in the service worker, so scene code it uses must not need `document`). `fit()` in `v-timer.js` and `v-back.js` gives the window whatever room is left, so those screens never scroll; the chimes are synthesized in `offscreen.js`.

**The home page is `docs/index.html` with `docs/site/`**, in Egyptian Arabic. GitHub Pages serves `docs/` from `main` at https://qbebo.github.io/pixel-pomodoro/, so a merge to `main` publishes it, and `docs/privacy.html` has to keep its address. `html[data-on]` is `laptop`, `phone` or `other`: a phone can't run the extension, so there every button offers ways to send it to the laptop. `page.js` moves the tomato from window to window with the scroll and runs the demos, `tomato.js` draws it in 3D with plain WebGL2 (the page also works without it), and `art/` holds copies of `src/scene.js`, `src/sprites.js` and `src/garden-art.js`. `core.test.mjs` fails when a copy is old. The Arabic headings are drawings (`.ink`) next to their words (`.sr`), because iPhones don't join the letters of that font: change the words in `.sr`, then run `node tools/build_site.mjs`. What the page says about the extension has to stay true when the extension changes.

## Things to keep in mind

- **New settings:** add the default to `DEFAULT_SETTINGS`. It also reaches people who update, so anything that changes their experience stays off there and goes in `FRESH`, which only new installs get. Settings with a fixed list go in `CHOICES`, numbers in `LIMITS`. `cleanBackup()` in `src/v-settings.js` checks restored backups, so make sure it accepts the new setting.
- **Loosening during focus:** a settings change that makes leaving easier has to be recognized by `loosens()`, so it asks for the wait first. Strict mode (`isLocked`) and the wait (`needsWait`) are also enforced in `command()`, not only in the UI.
- **Text:** all interface text is in `src/i18n.js`, in English and Arabic; add both. `_locales/` only holds the name and description for the manifest. Text that changes with a number uses plural forms (`t()` picks one). The layout is right-to-left in Arabic, so use logical CSS properties. On wide pages the controls come first in reading order and the pixel window second, so in Arabic the controls are on the right. The picture inside the window is not mirrored.
- **Permissions and privacy:** no access to websites at install, and nothing leaves the device except phone alert text sent to ntfy. If this changes, update `README.md`, `docs/privacy.html` (the live privacy policy, served by GitHub Pages) and `store/STORE-LISTING.md`.
- **No new distractions:** features must not pop up, make noise or notify during a focus session. The reasoning is in `specs/2026-12-21-retention-design.md`.
- **Leaving a phase early:** Skip and Reset save what is needed for `undo` in `storage.session`, and keep the minutes in `stats` (`ms` only, never `n`). Anything new that ends a phase early should go through `command()` the same way.
- Tests reach service worker internals through `self.__ppTest` in `background.js`, and set the hour outside the window with `globalThis.__ppHour`.
