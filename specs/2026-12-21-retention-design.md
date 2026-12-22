# Retention: daily reminder, milestones and tomato looks, weekly recap

Status: approved on 21 December 2026 and built in 1.4.0.

## Why

People install a focus timer, use it for a few days and then forget it. Three features should bring them back, day after day:

- a daily reminder,
- milestones that unlock new tomato looks,
- a weekly recap.

The owner chose these three. They also set the main rule: **it must not add distractions.** Pixel Pomodoro exists to help people focus, so a feature that interrupts studying is a failure, even if it brings people back.

## Goals

- A person who missed a day gets one gentle nudge, at a time they chose.
- Long-term users have something to work toward beyond today's goal.
- Once a week, people see their progress, so the effort feels real.

## Non-goals

- No accounts, no leaderboards, no sharing.
- No new permissions. The extension already has `alarms`, `notifications` and `storage`, and new permissions mean a slower store review and a scarier install warning.
- No paid or locked content.

## Anti-goals: failure even if it works

- Anything that pops up, plays a sound or sends a notification while a focus session runs.
- More than one reminder a day, or a reminder on a day you already studied.
- Guilt messages ("You failed your streak!") or pressure copy.
- A popup that gets permanently longer or busier. Cards on the Timer tab appear once, then go away.

## Approaches considered

1. **Fit into the existing tabs (chosen).** Milestones and looks go in the Garden. The weekly recap and "new look unlocked" are one-time cards on the Timer tab. The reminder is a setting. No new tab, so the popup stays as simple as today.
2. **A new fourth tab, "Rewards".** This gives milestones a clear home, but adds navigation, and a fourth tab barely fits the 380px popup header.
3. **Notifications.** Achievements and the recap would arrive as system notifications. They're more visible, but they break the "no distractions" rule. Rejected.

The owner left the how to me, so this is my pick.

## Design

### 1. Daily reminder

- **Where:** a new **Daily reminder** card in Settings.
  - It has a switch (off by default) and a time.
  - The default time is 17:00.
  - The time is chosen from a list of half-hours, the same kind of select as the other settings.
- **When:**
  - It shows at most once a day, at the chosen time.
  - It only shows if **no tomato has been grown yet that day** and no session is running or paused.
  - If the computer was asleep at that time, it may still show within 2 hours after. Later than that, it skips the day; a reminder at midnight is worse than none.
- **What:**
  - One silent system notification: no sound and no phone alert. It goes away on its own.
  - The text rotates through a few gentle lines, in English and Arabic. Example: "Your garden is waiting. One tomato today?"
  - Clicking it opens the Timer.
- **How:** a named `chrome.alarms` alarm. `sync()` currently clears *all* alarms, so it has to clear only `phase` and `badge`.

### 2. Milestones and tomato looks

- **Milestones**, each a small pixel badge:
  - **Tomatoes:** first tomato, 10, 50, 100, 250, 500.
  - **Streaks:** 3, 7, 14, 30 days.
  - **Golden tomatoes:** 1, 10.
- **Looks:** some milestones unlock a new look for *your* tomato:

  | Look | Unlocked by |
  |---|---|
  | Classic red | from the start |
  | Sunny yellow | 10 tomatoes |
  | Green zebra (striped) | a 7-day streak |
  | Purple heirloom | 100 tomatoes |
  | Shiny golden | a 30-day streak |

  The looks are recolours of the current pixel tomato, so the art style stays the same. The cup for breaks doesn't change.
- **Where:** a new **Milestones** section in the Garden, after Today.
  - It shows a grid of badges. Earned ones are in colour; locked ones are grey with what's left ("12 more tomatoes").
  - Under the grid, a row of looks to pick from. Locked looks show their milestone.
- **What the look changes:**
  - the big timer tomato,
  - the tomato on the block page,
  - the toolbar icon.

  The Garden history stays classic red, because it's a record of what you grew.
- **Announcing, quietly:**
  - A milestone reached at the end of a focus session is added as one line to the existing "session done" notification. It never gets its own notification.
  - The next time the Timer tab opens while no focus session is running, a one-line card shows: "New look unlocked: Sunny yellow · Try it · ✕". It disappears after "Try it", "✕", or a day.
- **Existing users:** milestones are worked out from their history. Long-time users get their earned badges without any announcements, and only the newest unlocked look gets a card.

### 3. Weekly recap

- **Where:** a one-time card at the top of the Timer tab, on the first open in a new week. It never shows while focus is running. It closes with "Got it", or by itself after 2 days.
- **Content:**
  - last week's tomatoes and focus time,
  - days with a golden tomato,
  - the best day,
  - the change from the week before ("+4 tomatoes").

  One plain line, no guilt. If both weeks had zero tomatoes, it doesn't show.
- **Week start:** taken from the browser's language and region where it can tell; otherwise Monday. For example, Saturday or Sunday for Arabic regions.
- **Also in the Garden:** a small "This week vs last week" line in the Today card, so the numbers are always there.

## Constraints

- Works in English and Arabic, including right-to-left layout.
- Fits the 380×600 popup with no sideways scrolling.
- Respects "reduced motion".
- Everything stays in `chrome.storage.local`.
- Backups include the new data: the chosen look, seen cards and reminder settings.
- "Reset all settings" keeps earned milestones; they are progress.
- "Clear progress" clears them and the chosen look.
- The store listing and privacy page need no change, because no new data leaves the device.

## Calls I made (check these)

- The reminder runs every day of the week. There's no day picker, to keep the setting simple.
- The reminder has its own switch, separate from "Show a notification".
- Streak milestones count your best streak ever, so breaking a streak never takes a badge away.
- The looks and the reminder add no sound and nothing on the phone.

## Left to the builder

- The exact recolour palettes for the looks.
- The pixel art for the badges, in the existing style.
- The rotating reminder lines and badge names, short and warm, in both languages.
- The test cases, in the existing CDP test style:
  - the reminder skips when a tomato exists,
  - nothing shows during focus,
  - milestones are worked out from history,
  - the chosen look appears on the timer, block page and icon,
  - the recap shows once per week.
