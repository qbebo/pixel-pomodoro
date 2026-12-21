# Pixel Pomodoro

A Pomodoro timer for Chrome, Brave and Edge. A pixel tomato fills in one pixel at a time while you focus,
and a cup of tea fills up during breaks. Distracting sites are blocked during focus and open again on breaks.

## Features
- Focus, short break and long break, with your own lengths and the long break every N sessions
- Blocks Facebook, Instagram, TikTok, X, Snapchat, Reddit, Pinterest and Threads by default. YouTube is not blocked unless you add it.
- A block screen with a quote, the time left and a small tomato
- Strict mode: a focus session can't be paused, skipped or reset
- 8-bit chime and notifications when time is up
- English and Arabic, with right-to-left layout
- A daily goal: reach it and that day earns a golden tomato
- Streaks: days in a row you reached your goal, shown with a pixel flame in the popup
- Your garden: every tomato you have earned, a 6-month calendar and your recent days
- One page with three tabs (Timer, Garden, Settings), as the toolbar popup or as a full tab
- Live countdown on the toolbar icon (minutes and seconds) and an icon that fills up with the timer
- A small timer in the corner of websites while a session runs (can be turned off or moved)
- "What are you working on?" label for each session, shown in your garden
- One-click "Block this site" from the popup
- Backup and restore of settings and progress
- Coming back from breaks: a heads-up 1 minute before a break ends; if you are away from the computer when it ends,
  a come-back screen opens (ringing pixel tomato, time away, today's goal, streak warning), the chime repeats and gets louder,
  and focus waits for you instead of starting without you. Snooze 5 minutes once.
- Optional phone alerts through the free ntfy app (Android and iPhone), repeated on your schedule until you are back: only the alert text is sent, to a private random topic on ntfy.sh or your own ntfy server
- Your own come-back messages, shown on the come-back screen, in notifications and on your phone
- Keyboard: Alt+Shift+O opens the timer, Alt+Shift+S starts or pauses from any tab, Space starts or pauses on the page

## Install for testing
1. Open `brave://extensions` (or `chrome://extensions`) and turn on Developer mode.
2. Click Load unpacked and pick this folder.

## Publishing
Run `python tools/build_zip.py` and upload the zip from `dist/` to the Chrome Web Store developer dashboard.
The extension does not ask for access to all websites when it is installed. The store asks why each permission is needed:
- `declarativeNetRequest`: to stop blocked sites from loading during focus
- `tabs`: to send a tab that tries to open a blocked site, or is already open on one when focus starts, to the block screen
- `alarms`, `notifications`, `offscreen`: to end the timer on time, notify you, play the chime and keep the toolbar countdown ticking every second
- Access to websites (optional, asked for only when you turn on the timer on websites): to show the small timer in the corner during a session (it only reads the timer state; it never reads the page)
- Access to `https://ntfy.sh/`: to send phone alerts, when they are on. A custom ntfy server is asked for when you save it
- `storage`: to save settings and progress on this device
- `scripting`: to add the corner timer to websites once you turn it on, including tabs that are already open
- `idle`: to know whether you are at the computer when a break ends, so the wake-up call only rings when you are away
- `favicon`: to show site icons in settings

Privacy: everything is stored locally with `chrome.storage.local`. Nothing is sent anywhere, unless you turn on phone alerts: then only the alert text goes to ntfy.sh.

## Privacy policy

https://qbebo.github.io/pixel-pomodoro/privacy.html (the page is `docs/privacy.html`, served by GitHub Pages).

## Making the store zip

```
python tools/build_zip.py
```

This writes `dist/Pixel-Pomodoro-<version>.zip` with only the extension's files. Raise `version` in `manifest.json` before each upload. The store listing text and images are in `store/`.
