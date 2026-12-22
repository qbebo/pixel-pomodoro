# Pixel Pomodoro: Chrome Web Store listing

Copy each part into the matching field of the Developer Dashboard.

---

## 1. Package

Upload `dist/Pixel-Pomodoro-<version>.zip`. Make it with `python tools/build_zip.py`.

## 2. Store listing tab

**Category:** Productivity → Workflow & Planning
**Language:** English (then add Arabic, see section 6)

**Title and summary:** these come from the zip itself (Pixel Pomodoro, and the short description).

**Description (English):**

```
Pixel Pomodoro is a focus timer with a pixel tomato that ripens as you work. Focus in short sessions, take real breaks, and watch your garden grow.

FOCUS WITH A TOMATO
• Pick your focus, short break and long break times.
• A pixel tomato ripens on its vine, pixel by pixel, as the minutes pass.
• The window follows your clock, from morning light to a night with stars.
• Live countdown on the toolbar icon, plus an optional small timer in the corner of every website.
• Name what you're working on, and see it in your history.
• Keyboard shortcuts: open the timer, or start and pause from any tab.

BLOCK DISTRACTIONS WHILE YOU FOCUS
• Facebook, Instagram, TikTok, X, Reddit and more are blocked during focus and open again on your break.
• Add or remove any site, or block the site you're on with one click.
• Close only YouTube Shorts, Instagram Reels and Facebook Reels, and keep the rest of the site.
• Allow one video, playlist or page on a blocked site, for today or for good.
• YouTube itself is not blocked unless you add it, because many people study with it.
• Tempted to quit early? A 15-second wait gives you time to change your mind.
• Opening a blocked site shows a motivating quote instead. Add your own quotes too.
• Strict mode: once focus starts, it can't be paused or skipped.

TAKE REAL BREAKS
• Your tomato talks to you on breaks and shows you what to do: stretch, walk, drink water, rest your eyes, have a snack or make a warm drink.
• Short videos can stay closed on breaks too.
• Need a little more? Add 5 minutes, or keep going after a session ends.
• Left the computer during focus? It asks whether to count that time.

COME BACK FROM BREAKS
• A heads-up 1 minute before a break ends.
• If you're away from the computer when a break ends, a come-back screen opens with how long you've been away, today's goal and your streak, and the chime repeats louder until you return.
• Focus waits for you instead of counting minutes you aren't working.
• Snooze for 5 minutes, once.
• Optional phone alerts through the free ntfy app (Android and iPhone), repeated on your schedule until you're back.
• Write your own come-back messages.

GROW YOUR GARDEN
• Every finished focus session drops a ripe tomato into today's basket and grows your pixel garden. Click a plant to see that day.
• Reach your daily goal to earn a golden tomato and keep your streak.
• Reach milestones to unlock new looks for your tomato.
• See last week in one line, and turn on one quiet reminder a day if you like.
• A 6-month calendar and a list of your recent days.

MADE FOR EVERYONE
• English and Arabic, with full right-to-left layout.
• Backup and restore your settings and progress.
• Works in Chrome, Brave, Edge and other Chromium browsers.

PRIVATE BY DESIGN
Everything stays on your device. No account, no tracking, no ads. Phone alerts are off unless you turn them on, and then only the alert text is sent to the ntfy server you choose.
```

**Images** (in the `store/images` folder):

| Field | File |
|---|---|
| Store icon (128×128) | `store-icon-128.png` |
| Screenshots (1280×800, in this order) | `screenshot-1-en.png` … `screenshot-5-en.png` |
| Small promo tile (440×280) | `promo-small-440x280-en.png` |
| Marquee promo tile (1400×560) | `promo-marquee-1400x560-en.png` |

**Additional fields:**
- Official URL: leave empty
- Homepage URL: https://github.com/qbebo/pixel-pomodoro
- Support URL: leave empty (the store's support tab is used)
- Mature content: No

## 3. Privacy tab

**Single purpose description:**

```
A Pomodoro focus timer. It times focus sessions and breaks, blocks the sites the user chooses during focus, and helps the user come back to work when a break ends.
```

**Permission justifications:**

| Permission | Justification |
|---|---|
| storage | Saves the user's settings, the timer's state and their focus history on the device. |
| alarms | Ends focus sessions and breaks on time when the popup is closed, and shows the optional daily reminder at the hour the user chose. |
| notifications | Tells the user when a focus session or break ends, gives a heads-up 1 minute before a break ends, asks whether time away from the computer counts, and shows the daily reminder if the user turns it on. |
| offscreen | Plays the timer chime and runs a one-second clock that updates the countdown on the toolbar icon. |
| declarativeNetRequest | During focus, stops the sites on the user's block list and short video pages (such as YouTube Shorts) from loading, except pages the user allowed. Short videos can stay closed on breaks too. |
| tabs | Sends a tab that tries to open a blocked site during focus to the extension's block page (with a motivating quote), sends tabs already open on a blocked site there when focus starts, offers to block the site in the current tab, notices when a tab moves from a normal video to a blocked short video, shows the title of a page the user allowed, checks whether a tab is playing sound so that watching a lecture is not counted as being away, and reuses the extension's own page instead of opening duplicates. |
| favicon | Shows each site's icon next to it in the blocked sites list. |
| idle | Checks whether the user is at the computer when a break ends, so the wake-up call only rings when they are away, and whether they left during focus, to ask them if that time counts. |
| scripting | Adds the small on-page timer to websites after the user turns it on and allows access to websites, including tabs that are already open. |
| Host permission (https://ntfy.sh/*) | Sends the optional phone alerts to the ntfy service, only when the user turns phone alerts on. Access to all websites is optional: it is requested at runtime only if the user turns on the on-page timer, and a custom ntfy server is requested only when the user saves one. The extension never reads page content. |

**Remote code:** No, I am not using remote code.

**Data usage:** tick none of the data types. The developer does not collect or receive any user data. Everything is stored locally. Phone alerts are optional and only send alert text, chosen by the user, to the ntfy server they pick.

Tick all three certifications:
- I do not sell or transfer user data to third parties, apart from the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL:**

```
https://qbebo.github.io/pixel-pomodoro/privacy.html
```

The page is `docs/privacy.html` in this repo. Edit it and push, and the live page updates.

## 4. Distribution tab

- Visibility: **Public**
- Regions: All regions

## 5. Test instructions (optional)

```
No account or setup is needed. Click the toolbar icon and press Start. Facebook, Instagram and TikTok are blocked during focus. To see the come-back screen quickly: Settings → Timer → set Short break to 1 minute, start a break, and do not touch the mouse or keyboard for one minute before it ends.
```

## 6. Arabic listing

In the Store listing tab, add the language **Arabic**. The title and summary come from the zip. Use:

**Description (Arabic):**

```
بيكسل بومودورو مؤقت تركيز تنضج فيه طماطمة بيكسل كلما عملت. ركّز في جلسات قصيرة، وخذ استراحات حقيقية، وشاهد حديقتك تكبر.

ركّز مع طماطمة
• اختر مدة التركيز والاستراحة القصيرة والطويلة.
• تنضج طماطمة البيكسل على غصنها بيكسلًا بعد بيكسل مع مرور الدقائق.
• النافذة تتبع ساعتك، من ضوء الصباح إلى ليل مليء بالنجوم.
• عدّ تنازلي مباشر على أيقونة الإضافة، ومؤقت صغير اختياري في ركن كل موقع.
• اكتب ما تعمل عليه وشاهده في سجلك.
• اختصارات لوحة المفاتيح لفتح المؤقت أو بدئه وإيقافه من أي تبويب.

احظر المشتتات وقت التركيز
• فيسبوك وإنستجرام وتيك توك وإكس وريديت وغيرها تُحظر وقت التركيز وتُفتح في الاستراحة.
• أضف أي موقع أو احذفه، أو احظر الموقع الذي أنت فيه بضغطة واحدة.
• أغلق YouTube Shorts و Instagram Reels و Facebook Reels فقط، وأبقِ باقي الموقع مفتوحًا.
• اسمح بفيديو أو قائمة تشغيل أو صفحة واحدة من موقع محظور، لليوم فقط أو دائمًا.
• يوتيوب نفسه غير محظور إلا إذا أضفته، لأن كثيرين يذاكرون به.
• تريد إنهاء الجلسة مبكرًا؟ انتظار 15 ثانية يمنحك وقتًا لتغيّر رأيك.
• عند فتح موقع محظور يظهر اقتباس محفّز بدلًا منه، ويمكنك إضافة اقتباساتك.
• الوضع الصارم: بعد بدء التركيز لا يمكن إيقافه أو تخطيه.

خذ استراحة حقيقية
• طماطمتك تكلّمك في الاستراحة وتريك ماذا تفعل: تمدّد، أو تمشَّ، أو اشرب الماء، أو أرح عينيك، أو كُل لقمة خفيفة، أو أعدّ مشروبًا دافئًا.
• يمكن أن تبقى الفيديوهات القصيرة مقفلة في الاستراحة أيضًا.
• تحتاج وقتًا أكثر؟ أضف 5 دقائق، أو أكمل بعد نهاية الجلسة.
• تركت الجهاز وقت التركيز؟ تسألك الإضافة عند عودتك إن كان هذا الوقت يُحسب.

ارجع من الاستراحة
• تنبيه قبل نهاية الاستراحة بدقيقة.
• إن كنت بعيدًا عن الجهاز عند نهاية الاستراحة، تُفتح شاشة عودة تعرض مدة غيابك وهدف اليوم وسلسلتك، وتتكرر النغمة بصوت أعلى حتى تعود.
• التركيز ينتظرك بدل أن يحسب دقائق لا تعمل فيها.
• أجّل 5 دقائق، مرة واحدة فقط.
• تنبيهات اختيارية على هاتفك عبر تطبيق ntfy المجاني، تتكرر حسب اختيارك حتى تعود.
• اكتب رسائل العودة الخاصة بك.

ازرع حديقتك
• كل جلسة تركيز تكملها تُسقط طماطمة ناضجة في سلة اليوم وتكبر بها حديقتك. اضغط على نبتة لترى يومها.
• حقق هدفك اليومي لتربح طماطمة ذهبية وتحافظ على سلسلتك.
• حقق إنجازات تفتح أشكالًا جديدة لطماطمتك.
• شاهد أسبوعك الماضي في سطر واحد، وفعّل تذكيرًا هادئًا مرة في اليوم إن أردت.
• تقويم لآخر 6 أشهر وقائمة بأيامك الأخيرة.

للجميع
• بالعربية والإنجليزية، مع اتجاه كامل من اليمين لليسار.
• نسخ احتياطي واستعادة للإعدادات والتقدّم.
• يعمل على كروم وبريف وإيدج ومتصفحات كروميوم الأخرى.

خصوصيتك أولًا
كل شيء يبقى على جهازك. بلا حساب ولا تتبّع ولا إعلانات. تنبيهات الهاتف متوقفة إلا إذا فعّلتها، وعندها يُرسل نص التنبيه فقط إلى خادم ntfy الذي تختاره.
```

**Images:** `screenshot-1-ar.png` … `screenshot-5-ar.png`, `promo-small-440x280-ar.png`, `promo-marquee-1400x560-ar.png`.

---

## Updating later

1. Change the code and raise `version` in `manifest.json` (for example 1.3.0 → 1.3.1).
2. Run `python tools/build_zip.py`, then upload the new zip from `dist/` under **Package → Upload new package**.
3. Submit for review. After approval, everyone who installed it gets the update on their own within a few hours.
