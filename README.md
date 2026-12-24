# Pixel Pomodoro

A Pomodoro timer for Chrome, Brave and Edge. A pixel tomato ripens on its vine, one pixel at a time, while you focus,
and a glass of tea fills up during breaks. Distracting sites are blocked during focus and open again on breaks.

Home page: https://qbebo.github.io/pixel-pomodoro/ (Arabic, `docs/index.html`).
Install it from the [Chrome Web Store](https://chromewebstore.google.com/detail/pixel-pomodoro/clldjmaekbgmgocdkjfjlldlmcakggkf).

## Features
- Focus, short break and long break, with your own lengths and the long break every N sessions
- Blocks Facebook, Instagram, TikTok, X, Snapchat, Reddit, Pinterest and Threads by default. YouTube is not blocked unless you add it.
- YouTube, Instagram and Facebook each have three choices: open, without the short videos, or blocked
- Allow one video, playlist or page on a blocked site, for today or for good
- A 15-second wait before you leave a session early (the first minute is free)
- A block screen with a quote, the time left and your tomato. On breaks it suggests a rest instead
- Strict mode: a focus session can't be paused, skipped or reset
- Breaks open a pixel window: the sun breathes with you for a minute, then your tomato talks to you and shows you what to do: stretch, walk, drink water, rest your eyes, have a snack or make a warm drink. Short videos can stay closed on breaks too
- +5 minutes, and "Keep going" for 5 minutes after a session ends
- If you leave the computer during focus, it asks on return whether that time counts
- A chime in four sounds, and notifications when time is up
- An optional daily reminder: one silent note, only on days with no tomato yet
- English and Arabic, with right-to-left layout
- A daily goal: reach it and that day earns a golden tomato
- Streaks: days in a row you reached your goal, shown with a pixel flame in the popup
- The window follows the clock: morning, day, sunset or a night with stars. Clouds come over the sun while you are paused
- When a session ends, the ripe tomato drops into a basket with today's others, and the one that reaches your goal is golden
- Undo after Skip, Reset and End break, and the minutes of a session you leave early still count as focus time
- 12 milestones, each with its own badge, some of which unlock new looks for the tomato, and last week in one line at the start of a new week
- Your garden: a pixel garden with a plant for each of the last days (click one to see that day), a butterfly on days you reach your goal, a calendar and your recent days
- One page with three tabs (Timer, Garden, Settings), with settings in six short sections, as the toolbar popup or as a full tab
- Live countdown on the toolbar icon (minutes and seconds) and an icon that ripens with the timer
- A small timer in the corner of websites while a session runs (can be turned off or moved)
- "What are you working on?" label for each session, shown in your garden, with your last few tasks one click away
- One-click "Block this site" from the popup
- Backup and restore of settings and progress
- Coming back from breaks: a heads-up 1 minute before a break ends; if you are away from the computer when it ends,
  a come-back screen opens (sunrise, a ringing alarm clock, time away, today's goal, streak warning), the chime repeats and gets louder,
  and focus waits for you instead of starting without you. Snooze 5 minutes once.
- Optional phone alerts through the free ntfy app (Android and iPhone), repeated on your schedule until you are back: only the alert text is sent, to a private random topic on ntfy.sh or your own ntfy server
- Your own come-back messages, shown on the come-back screen, in notifications and on your phone
- Keyboard: Alt+Shift+O opens the timer, Alt+Shift+S starts or pauses from any tab, Space starts or pauses on the page

## Install for testing
1. Open `brave://extensions` (or `chrome://extensions`) and turn on Developer mode.
2. Click Load unpacked and pick this folder.

## Tests
`node tests/run.mjs` runs the extension in Chromium against a small local server (needs Playwright and openssl).
`node tests/live.mjs "<path to Brave, Edge or Chrome>"` tries the blocking on the real sites, in a separate empty profile.

## Publishing
Run `python tools/build_zip.py` and upload the zip from `dist/` to the Chrome Web Store developer dashboard.
The extension does not ask for access to all websites when it is installed. The store asks why each permission is needed:
- `declarativeNetRequest`: to stop blocked sites and short videos from loading during focus, and short videos on breaks if you choose
- `tabs`: to send a tab that tries to open a blocked site, or is already open on one when focus starts, to the block screen
- `alarms`, `notifications`, `offscreen`: to end the timer on time, notify you, remind you once a day if you turn it on, play the chime and keep the toolbar countdown ticking every second
- Access to websites (optional, asked for only when you turn on the timer on websites): to show the small timer in the corner during a session (it only reads the timer state; it never reads the page)
- Access to `https://ntfy.sh/`: to send phone alerts, when they are on. A custom ntfy server is asked for when you save it
- `storage`: to save settings and progress on this device
- `scripting`: to add the corner timer to websites once you turn it on, including tabs that are already open
- `idle`: to know whether you are at the computer when a break ends, so the wake-up call only rings when you are away, and whether you left during focus
- `favicon`: to show site icons in settings

Privacy: everything is stored locally with `chrome.storage.local`. Nothing is sent anywhere, unless you turn on phone alerts: then only the alert text goes to ntfy.sh.

## Privacy policy

https://qbebo.github.io/pixel-pomodoro/privacy.html (the page is `docs/privacy.html`, served by GitHub Pages).

## Making the store zip

```
python tools/build_zip.py
```

This writes `dist/Pixel-Pomodoro-<version>.zip` with only the extension's files. Raise `version` in `manifest.json` before each upload. The store listing text and images are in `store/`.
