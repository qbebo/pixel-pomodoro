# Living window: harvest, clock, garden details and small comforts

Status: approved on 22 December 2026, built for 1.4.0.

## Why

The pixel window and the garden are what people like most. They should react to what the person does, and a wrong click or an unfinished session should not feel like a loss.

## What was agreed

1. **Harvest.** When a session ends, the ripe tomato drops off the vine into a basket with today's tomatoes, the count goes up by one, and the break starts as usual. About 3 seconds, no extra sound, once per session, only after focus. The tomato that reaches the daily goal is golden.
2. **The window follows the clock:** morning, day, evening, night with stars. The garden too. Breaks stay dim (night at night) and coming back is always a sunrise.
3. **Living garden.** Clicking a plant shows that day. A butterfly visits when today's goal is reached.
4. **Paused looks paused:** clouds cover the sun.
5. **A picture for each kind of notification.**
6. **Undo** after Skip, Reset and End break.
7. **Minutes are kept** when a session is left early. They count as time, never as a tomato, and only from the first full minute.
8. **A fresh start each day:** the session dots start again after a night, not at midnight in the middle of studying.
9. **Recent tasks** under the work field.
10. **The end time** next to the state.
11. The quote follows the language, and clearer words for allowing a page.

## Anti-goals

- Anything that moves, pops up or makes a sound during focus.
- New permissions or new settings.
- A way around strict mode or the wait: undo only goes back to the session that was just left.

## Approaches considered

- **Harvest as a card over the page:** easier, but it hides the window and has to be closed. Rejected for playing it inside the window.
- **Notification pictures as files:** simple, but one more set of images to keep in step with the art. Drawn in the service worker instead, with the normal icon as a fallback.
- **A date in the state for the fresh day:** not needed. The time of the last phase change (`sid`) is already saved.

## Added the same day: a tomato that talks

The owner wanted the extension to be friendly and talkative on breaks: stretch, drink, eat something, with a small animation. The how was left to me.

- **The tomato is the friend.** It already sits in the window, so it speaks in a bubble under it and acts out what it says: stretch, walk, water, rest the eyes, snack, warm drink. A separate character would compete with it.
- **Short breaks and long breaks take their own turns.** Long ones have time for a snack or a warm drink.
- **It says three short lines in the first minute after the breathing, then it is quiet,** and has one last line before the break ends. The point is to get up, not to watch.
- **"Did it!"** makes it jump for joy, and then "Something else" gives another idea.
- **Only on breaks,** with no sound and no extra notification. Before focus it only says hello.
