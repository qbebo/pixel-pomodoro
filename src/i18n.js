// All interface text in English and Arabic.

const STR = {
  en: {
    appName: 'Pixel Pomodoro',
    more: '+5 min', flowT: 'Still in the zone?', flowBtn: 'Keep going 5 min',
    sCalm: 'Breaks without scrolling', sCalmHint: 'Shorts, Reels and TikTok stay closed on breaks too, if you block them.',
    breakCalm: 'Break: sites are open, short videos stay closed', breakTag: '{site} stays closed on breaks too', leftBreak: 'left in your break', goBack: 'Go back',
    say_stretch: ["Let's stretch! Arms up, with me.", 'Now roll your shoulders, slowly.', 'Turn your head left, then right.'],
    say_walk: ["Come on, let's take a little walk.", 'To the door and back still counts!', "Go ahead, I'll keep your seat warm."],
    say_water: ['Time for some water. Cheers!', 'A big glass, not a tiny sip.', 'Tomatoes need water too, you know.'],
    say_eyes: ['Rest your eyes. Look far away.', 'Now blink slowly, a few times.', 'The screen can wait, I promise.'],
    say_snack: ['Snack time! Something small.', 'Fruit or nuts? Not a tomato, please!', 'Chew slowly. We have time.'],
    say_tea: ["Let's make something warm to drink.", "Tea or coffee? I'll wait here.", 'Hold the cup and just do nothing.'],
    sayDone: ['Well done!', "That's the spirit!", 'Look at you go!', "I'm proud of you."], sayEnd: 'Nice break. Ready when you are.', didIt: 'Did it!', another: 'Something else',
    do_stretch: 'we stretch', do_walk: 'we take a walk', do_water: 'we drink some water', do_eyes: 'we rest our eyes', do_snack: 'we have a snack', do_tea: 'we make a warm drink',
    hi_morning: 'Good morning! Ready to focus?', hi_day: 'Hello! Ready to focus?', hi_evening: 'Good evening! Ready to focus?', hi_night: 'Still up? Ready to focus?',
    breathIn: 'Breathe in', breathOut: 'Breathe out', breathAgain: 'Breathe again', endBreak: 'End break', skipBreak: 'Skip break', breakPlan: 'First we breathe, then {i}.',
    awT: 'You were away for {m} minutes', awB: 'Were you still studying?', awYes: 'Yes, count it', awNo: 'No, take it out', awCard: 'You were away for {m} min. Were you still studying?',
    sAwayNote: 'Ask me if I leave during focus', sAwayNoteHint: 'When you come back after 5 minutes or more. It stays quiet while a video or sound is playing.',
    sTone: 'Which sound', sToneHint: 'The wake-up call keeps its alarm sound.', tone_classic: '8-bit', tone_bell: 'Bell', tone_soft: 'Soft', tone_wood: 'Wood',
    sRemind: 'Daily reminder', sRemindOn: 'Remind me to start', sRemindHint: 'One silent note, only on days with no tomato yet.', sRemindAt: 'Time',
    rmL: ['Your garden is waiting. One tomato today?', 'Got 25 minutes? Start with just one tomato. 🍅', 'Small step: open the page you need and press Start.', 'A quiet moment is a good time for a tomato. 🌱'],
    gotIt: 'Got it', untilT: '{s} until {t}', oSkip: 'Session skipped', oReset1: 'Session reset', oKept: '{a}, {h} kept', oBreakEnd: 'Break ended', hvN: '{p} today', hvGold: 'Goal reached: a golden tomato!', recentT: 'Recent tasks', gPick: 'Click a plant to see its day', gStar: 'Goal reached', helloT: 'Welcome! Press Start and your first tomato begins to ripen. The sites on your list stay closed until your break.', helloBtn: 'Choose sites', rcT: 'Last week: {p}, {h}.', rcGold: 'Golden days: {n}.', rcBest: 'Best day: {d} ({n}).', rcUp: '{n} more than the week before!',
    ntLook: 'New look unlocked: {l}', ntTry: 'Try it', nBadge: 'New badge: {b}!',
    gWeek: 'This week: {a} · Last week: {b}', gMiles: 'Milestones', gMilesN: '{n} of {m}', gEarned: 'Earned', gLooks: 'Your tomato',
    left_n: '{n} to go', left_streak: { one: '1 day to go', other: '{n} days to go' }, left_gold: '{n} to go',
    mile_t1: 'First tomato', mile_t10: '10 tomatoes', mile_t50: '50 tomatoes', mile_t100: '100 tomatoes', mile_t250: '250 tomatoes', mile_t500: '500 tomatoes',
    mile_s3: '3-day streak', mile_s7: '7-day streak', mile_s14: '14-day streak', mile_s30: '30-day streak', mile_g1: 'First golden day', mile_g10: '10 golden days',
    look_classic: 'Classic red', look_yellow: 'Sunny yellow', look_zebra: 'Green zebra', look_purple: 'Purple heirloom', look_gold: 'Shiny golden', lookOn: 'In use', lookPick: 'Use it',
    sLeave: 'Leaving a session early', lEasy: 'Anytime', lWait: 'After 15 sec', lStrict: 'Strict',
    lEasyHint: 'One click ends the session and opens your sites.', lWaitHint: 'A short wait before you reset, skip or open a site. The first minute is free.',
    waitT: 'Break this session?', waitB: 'Take a breath. If you still want to leave in a few seconds, you can.', waitKeep: 'Keep focusing', waitIn: 'Leave in {n}', waitLeave: 'Leave the session',
    sAllow: 'Allowed pages', sAllowHint: 'A lecture, playlist or group that stays open while the rest of its site is blocked.', sAllowPh: 'Paste a link', sAllowBad: "This link can't be allowed. Paste a link to one video, playlist or page, not a home page or Shorts.",
    oNoAllow: 'No allowed pages yet.', untilToday: 'Today only', untilAlways: 'Always',
    allowThis: 'Allow this page', allowWhat: 'What do you want to open?', kVideo: 'This video only', kList: 'The whole playlist', kPage: 'Only this page and its sub-pages', forToday: 'Allow for today', forAlways: 'Always allow',
    nameVideo: 'YouTube video {v}', nameList: 'YouTube playlist {v}', nameListT: 'Playlist: {t}', allowStrict: "Strict mode is on, so pages can't be allowed until this session ends.",
    blockingParts: 'Blocking Shorts and Reels', ntParts: 'New: block Shorts and Reels, keep the lectures.', ntPartsOn: 'Turn on',
    focus: 'Focus', short: 'Short break', long: 'Long break',
    start: 'Start', pause: 'Pause', resume: 'Resume', reset: 'Reset', skip: 'Skip',
    readyBreak: 'Ready for a break', focusing: 'Focusing', onBreak: 'On a break', paused: 'Paused',
    session: 'Session {n} of {m}', lockedUntil: 'Locked until {t}', strictNote: 'Strict mode: this session runs to the end.',
    today: 'Today', pomos: '{n} tomatoes', pomo1: '1 tomato',
    blockingOn: { one: 'Blocking 1 site', other: 'Blocking {n} sites' }, blockingIdle: 'Sites lock when focus starts', breakOpen: 'Break: your sites are open', blockingOff: 'Site blocking is off',
    openFull: 'Open full screen', settings: 'Settings', close: 'Close',
    hm: '{h}h {m}m', mOnly: '{m}m',

    blockedTag: '{site} is blocked while you focus',
    leftFocus: 'left in this focus session',
    pausedFocus: 'Your focus session is paused. Sites stay locked until it ends.',
    backToWork: 'Back to work', newQuote: 'Another quote',
    breakTitle: 'Break time. The site is open.', stoppedTitle: 'The timer is stopped. The site is open.', openSite: 'Open {site}',

    nFocusT: 'Focus session done 🍅', nFocusB: 'Nice work. Time for a {m} minute break.', nFocusAuto: 'Nice work. Your {m} minute break has started.',
    nBreakT: 'Break is over', nBreakB: 'Ready for the next focus session?', nBreakAuto: 'Your next focus session has started.',

    navBlock: 'Blocking', navBreaks: 'Breaks', navAlerts: 'Alerts', sTimes: 'Session lengths', sBig: 'YouTube, Instagram and Facebook', sBigHint: 'Close only the short videos and keep the rest, or close the whole site. On Facebook, "No Reels" closes Watch too.', lvOpen: 'Open', lvShorts: 'No Shorts', lvReels: 'No Reels', lvBlock: 'Blocked', oBigAdded: '{d} is blocked. You can change it in its row above.', sSuggestAll: 'Show {n} more', sBreakCard: 'During a break', sTimeUp: 'When time is up', sStartOver: 'Start over', sStartOverHint: 'Clearing progress removes your tomatoes, streaks and badges. Resetting settings keeps them.',
    sTimer: 'Timer', sFocusLen: 'Focus', sShortLen: 'Short break', sLongLen: 'Long break', sInterval: 'Long break after', unitMin: 'min', unitSessions: 'sessions',
    sAutoBreak: 'Start breaks automatically', sAutoFocus: 'Start focus automatically after a break',
    sBlocking: 'Site blocking', sBlockOn: 'Block sites during focus', sBlockOnHint: 'They open again on your breaks.',
    sStrict: 'Strict mode', sStrictHint: "Once a focus session starts, you can't pause, skip or reset it.",
    sSites: 'Other blocked sites', sAddPh: 'Add a site, like example.com', sAdd: 'Add', sSuggest: 'Suggestions', 
    sBadSite: "That doesn't look like a website address.", sLockedSites: 'A strict focus session is running. You can add sites now, but removing sites or turning blocking off waits until it ends.',
    sAlerts: 'Sound and alerts', sSound: 'Play a sound', sVolume: 'Volume', sTest: 'Play', sNotify: 'Show a notification',
    sQuotes: 'Quotes', sQuotesHint: 'You see one when you open a blocked site.', sQuoteLang: 'Quote language',
    qAuto: 'Same as the app', qEn: 'English', qAr: 'Arabic', qBoth: 'Both',
    sMyQuotes: 'Your own quotes', sQuotePh: 'Write a quote that keeps you going', sAuthorPh: 'Who said it (optional)',
    sStats: 'Your progress', statToday: 'Today', statWeek: 'Last 7 days', statAll: 'All time', focused: 'focused',
    sGeneral: 'General', sLang: 'Language', langAuto: 'Automatic',
    sResetStats: 'Clear progress', sResetAll: 'Reset all settings', confirmStats: 'Clear all your progress? This cannot be undone.', confirmAll: 'Every setting goes back to its default. Your own quotes, your messages, your language and your phone topic and server stay.',
    saved: 'Saved', none: 'Nothing here yet', remove: 'Remove',
    sPrivacy: 'Everything stays on this device. No account, no tracking. If you turn on phone alerts, only the alert text is sent, through ntfy.',
    openGarden: 'Open your garden', goalOf: '{n} of {m} tomatoes', goalDone: 'Daily goal reached ★', streakTip: 'Streak: {d} days in a row at your goal',
    nGoalT: 'Daily goal reached! ★', nGoalB: 'You earned a golden tomato. Enjoy your break.', nGoalStreak: 'Golden tomato earned. That is {d} days in a row!',
    gTitle: 'Your garden', gSub: 'Every tomato you have grown by focusing', gTotal: 'Tomatoes', gGolden: 'Golden tomatoes', gGoldenU: 'Days you reached your goal',
    gStreak: 'Current streak', gBest: 'Best streak', gKeep: "Reach today's goal to keep it going", gStart: 'Reach your daily goal to start one', gMetToday: 'Goal reached today', gRecord: 'Your record', days: '{n} days', day1: '1 day',
    gToday: 'Today', gGoalNote: 'Daily goal: {n}', gTodayDone: 'Goal reached. Golden tomato earned!', gLeft: '{n} more for a golden tomato', gGoldTip: 'Reach your goal to turn this one golden',
    gCalendar: 'Last 6 months', gCalendar3: 'Last 3 months', gDays: 'The last {n} days', gAllMiles: 'Show all milestones', gShowMore: { one: 'Show 1 more day', other: 'Show {n} more days' }, gCalSub: 'Brighter means more tomatoes', gLess: 'Less', gMore: 'More', gGoalMet: 'Goal met', gNone: 'No tomatoes',
    gHarvest: 'Harvest', gHarvestSub: 'Your recent days', gEmptyT: 'Your garden is empty', gEmptyB: 'Finish your first focus session to grow your first tomato.',
    sGoal: 'Daily goal', unitPomos: 'tomatoes', sOpenGarden: 'Open your garden',
    oTimer: 'Timer', oNextSession: 'A session is running. New times apply from the next session.', cancel: 'Cancel', undo: 'Undo',
    oAllAdded: 'You added all the suggestions.', oNoQuotes: 'Add a line that keeps you going. It will show up on the block screen.',
    oAlready: '{d} is already blocked.', oCovered: '{d} is already blocked through {c}.', oRemoved: 'Removed {d}', oQuoteRemoved: 'Quote removed',
    oQuoteDup: 'You already added this quote.', oClear: 'Clear', oCleared: 'Progress cleared', oReset: 'Reset', oResetDone: 'Settings reset',
    tabTimer: 'Timer', tabGarden: 'Garden', tabSettings: 'Settings', tipLeft: '{p} · {t} left',
    taskPh: 'What are you working on?', taskSet: 'Working on: {t}', blockThis: 'Block {d}', oAdded: 'Added {d}',
    sOverlay: 'Timer on websites', sOverlayOn: 'Show a small timer on websites', sOverlayHint: 'Point at it to pause, or click it to open the app. It hides on full-screen videos.',
    sOverlayAsk: 'Your browser asks once to allow access to websites, so the timer can appear on them. Nothing on the pages is read.', oOverlayNo: 'The timer needs access to websites to show on them.', pServerPerm: 'Allow access to this server so alerts can be sent to it.',
    sOverlayPos: 'Corner', posBR: 'Bottom right', posBL: 'Bottom left', posTR: 'Top right', posTL: 'Top left',
    sKeys: 'Keyboard shortcuts', kOpen: 'Open the timer', kToggle: 'Start or pause from any tab', kSpace: 'Start or pause while this page is open', kSpaceKey: 'Space', kNotSet: 'Not set', kChange: 'Change shortcuts',
    sBackup: 'Backup', sBackupHint: 'Save your settings and progress to a file, or move them to another browser.', sExport: 'Save a backup', sImport: 'Restore a backup',
    impBad: "That file isn't a Pixel Pomodoro backup.", impAsk: 'Restore this backup?', impBody: 'Your settings are replaced by the ones in the file, and its days are merged into your progress.', impYes: 'Restore', impDone: 'Backup restored', expDone: 'Backup saved',
    goTimer: 'Go to the timer', statsMore: 'See all in your garden', gTasks: 'Worked on',
    wT: "Break's over. Come back! 🍅", wTitle: "Break's over!", wAway: "You've been away for", wBack: "I'm back. Start focus", wBackOnly: "I'm back",
    wFocusOn: 'Focus already started. Every minute counts.', wSnooze: '5 more minutes (only once)', wGoalLeft: '{n} more today for a golden tomato', wGoalDone: 'Goal reached today ★ One more makes it even sweeter.',
    wStreakRisk: 'Your {d}-day streak ends tonight unless you reach your goal.', wStill: 'Still in bed? Your tomato is waiting 🍅', wStill2: 'Last call! Get up and press Start ⏰',
    wL: ['The bed will still be there tonight. Your goal won\'t wait.', 'Count 5, 4, 3, 2, 1 and stand up before you think.', 'Splash cold water on your face and come back.', 'One more tomato. Just one.', 'Future you is watching. Make them proud.', "You didn't come this far to stop at a break.", 'Tired is fine. Lying down is the trap. Sit up.', 'Two minutes of starting beats an hour of waiting.'],
    nWarnT: '1 minute left in your break ⏳', nWarnB: "Get up now, so you're ready when it ends.",
    sBack: "If you're away when a break ends", sWake: 'Call me back', sWakeHint: "If the computer hasn't been touched for a minute, a come-back screen opens and the chime repeats, louder each time, until you're back.",
    sWarn: 'Tell me 1 minute before a break ends', sPhone: 'Ring my phone too', sPhoneHint: 'Uses the free ntfy app. Only the alert text is sent, through the ntfy server.',
    p1: 'Install the ntfy app on your phone:', p2: 'In the app, tap + and subscribe to this topic:', p3: 'Send a test to check that it rings.',
    pCopy: 'Copy', pCopied: 'Copied', pTest: 'Send a test', pSent: 'Sent. Check your phone.', pFail: "Couldn't reach the ntfy server. Check your internet.", pTestMsg: 'It works! Your phone will ring when a break ends. 🍅', pNew: 'New topic',
    sWakeFor: 'Keep calling for', nMin: '{n} minutes',
    pAgain: "If you don't come back, ring again", pAgainHint: 'Stops as soon as you touch the computer.', pNever: "Don't ring again", pEvery: 'Every {n} min', pEvery1: 'Every minute', pTimes: 'up to {n} times', pTimes1: '1 more time',
    pServer: 'Use your own ntfy server', pServerHint: 'Only if you run one. In the app, subscribe to the topic on the same server.', pServerBad: 'Enter a full address, like https://ntfy.example.com', pServerOk: 'Server saved', save: 'Save', pDefault: 'Use ntfy.sh',
    sMyLines: 'Your come-back messages', sMyLinesHint: 'They show on the come-back screen, in the notification and on your phone, mixed with the built-in ones.', sLinePh: 'Write something that gets you out of bed',
    sOnlyMine: 'Use only my messages', oNoLines: "No messages yet. Write one that works on you.", oLineRemoved: 'Message removed', oLineDup: 'You already added this message.'
  },
  ar: {
    appName: 'بيكسل بومودورو',
    more: '+5 د', flowT: 'ما زلت مندمجًا؟', flowBtn: 'أكمل 5 دقائق',
    sCalm: 'استراحة بلا تصفّح', sCalmHint: 'تبقى Shorts و Reels و TikTok مقفلة في الاستراحة أيضًا إن كنت تحظرها.',
    breakCalm: 'استراحة: المواقع مفتوحة، والفيديوهات القصيرة مقفلة', breakTag: '{site} مقفل في الاستراحة أيضًا', leftBreak: 'متبقية في استراحتك', goBack: 'رجوع',
    say_stretch: ['هيا نتمدّد! ارفع ذراعيك معي.', 'والآن حرّك كتفيك ببطء.', 'أدر رأسك يمينًا ثم يسارًا.'],
    say_walk: ['هيا نتمشّى قليلًا.', 'حتى الباب والعودة تُحسب!', 'اذهب، سأحرس لك مكانك.'],
    say_water: ['حان وقت الماء. بالهناء!', 'كوب كامل، لا رشفة صغيرة.', 'حتى الطماطم تحتاج إلى الماء.'],
    say_eyes: ['أرح عينيك. انظر إلى شيء بعيد.', 'والآن ارمش ببطء عدة مرات.', 'الشاشة ستنتظر، أعدك.'],
    say_snack: ['وقت لقمة خفيفة!', 'فاكهة أم مكسرات؟ إلا الطماطم!', 'امضغ على مهل. لدينا وقت.'],
    say_tea: ['هيا نُعدّ مشروبًا دافئًا.', 'شاي أم قهوة؟ سأنتظرك هنا.', 'أمسك الكوب واسترخِ فقط.'],
    sayDone: ['أحسنت!', 'هكذا تكون الاستراحة!', 'رائع!', 'أنا فخور بك.'], sayEnd: 'استراحة جميلة. أنا جاهز، وأنت؟', didIt: 'فعلتها!', another: 'شيء آخر',
    do_stretch: 'نتمدّد', do_walk: 'نتمشّى', do_water: 'نشرب الماء', do_eyes: 'نريح أعيننا', do_snack: 'نأكل لقمة خفيفة', do_tea: 'نُعدّ مشروبًا دافئًا',
    hi_morning: 'صباح الخير! جاهز للتركيز؟', hi_day: 'أهلًا! جاهز للتركيز؟', hi_evening: 'مساء الخير! جاهز للتركيز؟', hi_night: 'ما زلت مستيقظًا؟ جاهز للتركيز؟',
    breathIn: 'شهيق', breathOut: 'زفير', breathAgain: 'تنفّس مرة أخرى', endBreak: 'إنهاء الاستراحة', skipBreak: 'تخطّي الاستراحة', breakPlan: 'نتنفّس أولًا، ثم {i}.',
    awT: { by: 'm', few: 'كنت بعيدًا {m} دقائق', other: 'كنت بعيدًا {m} دقيقة' }, awB: 'هل كنت ما زلت تذاكر؟', awYes: 'نعم، احسبها', awNo: 'لا، احذفها', awCard: { by: 'm', few: 'كنت بعيدًا {m} دقائق. هل كنت تذاكر؟', other: 'كنت بعيدًا {m} دقيقة. هل كنت تذاكر؟' },
    sAwayNote: 'اسألني إن تركت الجهاز وقت التركيز', sAwayNoteHint: 'عندما تعود بعد 5 دقائق أو أكثر. لا يسألك أثناء تشغيل فيديو أو صوت.',
    sTone: 'اختر النغمة', sToneHint: 'نداء الإيقاظ يحتفظ بصوت المنبّه.', tone_classic: 'كلاسيكية', tone_bell: 'جرس', tone_soft: 'هادئة', tone_wood: 'خشبية',
    sRemind: 'تذكير يومي', sRemindOn: 'ذكّرني أن أبدأ', sRemindHint: 'إشعار واحد صامت، فقط في الأيام التي لم تزرع فيها طماطمة بعد.', sRemindAt: 'الساعة',
    rmL: ['حديقتك تنتظرك. طماطمة واحدة اليوم؟', 'لديك 25 دقيقة؟ ابدأ بطماطمة واحدة فقط. 🍅', 'خطوة صغيرة: افتح الصفحة التي تحتاجها واضغط «ابدأ».', 'لحظة هادئة تناسب طماطمة. 🌱'],
    gotIt: 'حسنًا', untilT: '{s} حتى {t}', oSkip: 'تم تخطّي الجلسة', oReset1: 'أُعيدت الجلسة', oKept: '{a}، وحُفظت {h}', oBreakEnd: 'انتهت الاستراحة', hvN: '{p} اليوم', hvGold: 'تحقق الهدف: طماطمة ذهبية!', recentT: 'مهام أخيرة', gPick: 'اضغط على نبتة لترى يومها', gStar: 'تحقق الهدف', helloT: 'أهلًا بك! اضغط «ابدأ» لتبدأ أول طماطمة في النضج. تبقى مواقع قائمتك مغلقة حتى الاستراحة.', helloBtn: 'اختر المواقع', rcT: 'الأسبوع الماضي: {p}، {h}.', rcGold: 'أيام ذهبية: {n}.', rcBest: 'أفضل يوم: {d} ({n}).', rcUp: 'بزيادة {n} عن الأسبوع الذي قبله!',
    ntLook: 'شكل جديد: {l}', ntTry: 'جرّبه', nBadge: 'شارة جديدة: {b}!',
    gWeek: 'هذا الأسبوع: {a} · الأسبوع الماضي: {b}', gMiles: 'الإنجازات', gMilesN: '{n} من {m}', gEarned: 'حصلت عليها', gLooks: 'شكل طماطمتك',
    left_n: 'باقي {n}', left_streak: { one: 'باقي يوم واحد', two: 'باقي يومان', few: 'باقي {n} أيام', other: 'باقي {n} يومًا' }, left_gold: 'باقي {n}',
    mile_t1: 'أول طماطمة', mile_t10: '10 طماطم', mile_t50: '50 طماطمة', mile_t100: '100 طماطمة', mile_t250: '250 طماطمة', mile_t500: '500 طماطمة',
    mile_s3: '3 أيام متتالية', mile_s7: '7 أيام متتالية', mile_s14: '14 يومًا متتاليًا', mile_s30: '30 يومًا متتاليًا', mile_g1: 'أول يوم ذهبي', mile_g10: '10 أيام ذهبية',
    look_classic: 'أحمر كلاسيكي', look_yellow: 'أصفر مشمس', look_zebra: 'أخضر مخطط', look_purple: 'بنفسجي', look_gold: 'ذهبي لامع', lookOn: 'مستخدم', lookPick: 'استخدمه',
    sLeave: 'الخروج من الجلسة قبل نهايتها', lEasy: 'في أي وقت', lWait: 'بعد 15 ثانية', lStrict: 'صارم',
    lEasyHint: 'ضغطة واحدة تنهي الجلسة وتفتح مواقعك.', lWaitHint: 'انتظار قصير قبل الإعادة أو التخطي أو فتح موقع. أول دقيقة بلا انتظار.',
    waitT: 'تريد قطع هذه الجلسة؟', waitB: 'خذ نفسًا. إن بقيت تريد الخروج بعد ثوانٍ، يمكنك ذلك.', waitKeep: 'أكمل التركيز', waitIn: 'الخروج بعد {n}', waitLeave: 'اخرج من الجلسة',
    sAllow: 'صفحات مسموحة', sAllowHint: 'محاضرة أو قائمة تشغيل أو مجموعة تبقى مفتوحة وباقي موقعها محظور.', sAllowPh: 'الصق رابطًا', sAllowBad: 'لا يمكن السماح بهذا الرابط. الصق رابط فيديو أو قائمة تشغيل أو صفحة محددة، وليس الصفحة الرئيسية أو Shorts.',
    oNoAllow: 'لا توجد صفحات مسموحة بعد.', untilToday: 'اليوم فقط', untilAlways: 'دائمًا',
    allowThis: 'اسمح بهذه الصفحة', allowWhat: 'ماذا تريد أن تفتح؟', kVideo: 'هذا الفيديو فقط', kList: 'قائمة التشغيل كلها', kPage: 'هذه الصفحة وصفحاتها الفرعية فقط', forToday: 'اسمح اليوم', forAlways: 'اسمح دائمًا',
    nameVideo: 'فيديو يوتيوب {v}', nameList: 'قائمة تشغيل يوتيوب {v}', nameListT: 'قائمة تشغيل: {t}', allowStrict: 'الوضع الصارم مفعّل، فلا يمكن السماح بصفحات حتى تنتهي هذه الجلسة.',
    blockingParts: 'يحظر Shorts و Reels', ntParts: 'جديد: احظر Shorts و Reels واترك المحاضرات.', ntPartsOn: 'تفعيل',
    focus: 'تركيز', short: 'استراحة قصيرة', long: 'استراحة طويلة',
    start: 'ابدأ', pause: 'إيقاف مؤقت', resume: 'استئناف', reset: 'إعادة', skip: 'تخطٍّ',
    readyBreak: 'جاهز للاستراحة', focusing: 'وقت التركيز', onBreak: 'وقت الاستراحة', paused: 'متوقف مؤقتًا',
    session: 'الجلسة {n} من {m}', lockedUntil: 'مقفل حتى {t}', strictNote: 'الوضع الصارم: تستمر هذه الجلسة حتى نهايتها.',
    today: 'اليوم', pomos: { two: 'طماطمتان', few: '{n} طماطم', zero: '{n} طماطم', other: '{n} طماطمة' }, pomo1: 'طماطمة واحدة',
    blockingOn: { one: 'يحظر موقعًا واحدًا', two: 'يحظر موقعين', few: 'يحظر {n} مواقع', other: 'يحظر {n} موقعًا' }, blockingIdle: 'تُقفل المواقع عند بدء التركيز', breakOpen: 'استراحة: مواقعك مفتوحة', blockingOff: 'حظر المواقع متوقف',
    openFull: 'افتح بملء الشاشة', settings: 'الإعدادات', close: 'إغلاق',
    hm: '{h} س {m} د', mOnly: '{m} د',

    blockedTag: '{site} محظور وقت التركيز',
    leftFocus: 'متبقية في جلسة التركيز',
    pausedFocus: 'جلسة التركيز متوقفة مؤقتًا. تبقى المواقع مقفلة حتى تنتهي.',
    backToWork: 'عُد إلى عملك', newQuote: 'اقتباس آخر',
    breakTitle: 'وقت الاستراحة. الموقع مفتوح.', stoppedTitle: 'المؤقت متوقف. الموقع مفتوح.', openSite: 'افتح {site}',

    nFocusT: 'انتهت جلسة التركيز 🍅', nFocusB: { by: 'm', one: 'أحسنت. حان وقت استراحة دقيقة.', two: 'أحسنت. حان وقت استراحة دقيقتين.', few: 'أحسنت. حان وقت استراحة {m} دقائق.', other: 'أحسنت. حان وقت استراحة {m} دقيقة.' }, nFocusAuto: { by: 'm', one: 'أحسنت. بدأت استراحتك (دقيقة).', two: 'أحسنت. بدأت استراحتك (دقيقتان).', few: 'أحسنت. بدأت استراحتك ({m} دقائق).', other: 'أحسنت. بدأت استراحتك ({m} دقيقة).' },
    nBreakT: 'انتهت الاستراحة', nBreakB: 'جاهز لجلسة التركيز التالية؟', nBreakAuto: 'بدأت جلسة التركيز التالية.',

    navBlock: 'الحظر', navBreaks: 'الاستراحة', navAlerts: 'التنبيهات', sTimes: 'مدة الجلسات', sBig: 'يوتيوب وإنستجرام وفيسبوك', sBigHint: 'أغلق الفيديوهات القصيرة فقط وأبقِ الباقي، أو أغلق الموقع كله. في فيسبوك، «بلا Reels» يغلق Watch أيضًا.', lvOpen: 'مفتوح', lvShorts: 'بلا Shorts', lvReels: 'بلا Reels', lvBlock: 'محظور', oBigAdded: 'تم حظر {d}. يمكنك تغييره من صفه بالأعلى.', sSuggestAll: 'اعرض {n} أخرى', sBreakCard: 'أثناء الاستراحة', sTimeUp: 'عند انتهاء الوقت', sStartOver: 'ابدأ من جديد', sStartOverHint: 'مسح التقدّم يحذف طماطمك وسلسلتك وشاراتك. أما إعادة الإعدادات فلا تمسها.',
    sTimer: 'المؤقت', sFocusLen: 'التركيز', sShortLen: 'استراحة قصيرة', sLongLen: 'استراحة طويلة', sInterval: 'استراحة طويلة بعد', unitMin: 'دقيقة', unitSessions: 'جلسات',
    sAutoBreak: 'ابدأ الاستراحة تلقائيًا', sAutoFocus: 'ابدأ التركيز تلقائيًا بعد الاستراحة',
    sBlocking: 'حظر المواقع', sBlockOn: 'احظر المواقع وقت التركيز', sBlockOnHint: 'تُفتح من تلقاء نفسها في الاستراحة.',
    sStrict: 'الوضع الصارم', sStrictHint: 'بعد بدء جلسة التركيز لا يمكنك إيقافها أو تخطيها أو إعادتها.',
    sSites: 'مواقع محظورة أخرى', sAddPh: 'أضف موقعًا، مثل example.com', sAdd: 'إضافة', sSuggest: 'اقتراحات', 
    sBadSite: 'هذا لا يبدو عنوان موقع.', sLockedSites: 'جلسة تركيز صارمة تعمل الآن. يمكنك إضافة مواقع، أما حذف المواقع أو إيقاف الحظر فينتظر حتى تنتهي.',
    sAlerts: 'الصوت والتنبيهات', sSound: 'شغّل نغمة', sVolume: 'مستوى الصوت', sTest: 'تشغيل', sNotify: 'أظهر إشعارًا',
    sQuotes: 'الاقتباسات', sQuotesHint: 'يظهر أحدها عندما تفتح موقعًا محظورًا.', sQuoteLang: 'لغة الاقتباسات',
    qAuto: 'نفس لغة الإضافة', qEn: 'الإنجليزية', qAr: 'العربية', qBoth: 'الاثنتان',
    sMyQuotes: 'اقتباساتك', sQuotePh: 'اكتب اقتباسًا يحفّزك', sAuthorPh: 'القائل (اختياري)',
    sStats: 'تقدّمك', statToday: 'اليوم', statWeek: 'آخر 7 أيام', statAll: 'الإجمالي', focused: 'تركيز',
    sGeneral: 'عام', sLang: 'اللغة', langAuto: 'تلقائي',
    sResetStats: 'مسح التقدّم', sResetAll: 'إعادة كل الإعدادات', confirmStats: 'مسح كل تقدّمك؟ لا يمكن التراجع عن ذلك.', confirmAll: 'تعود كل الإعدادات إلى وضعها الافتراضي. تبقى اقتباساتك ورسائلك ولغتك وموضوع هاتفك وخادمه كما هي.',
    saved: 'تم الحفظ', none: 'لا يوجد شيء بعد', remove: 'حذف',
    sPrivacy: 'كل شيء يبقى على هذا الجهاز. بلا حساب ولا تتبّع. إن فعّلت تنبيهات الهاتف يُرسل نص التنبيه فقط عبر ntfy.',
    openGarden: 'افتح حديقتك', goalOf: { by: 'm', few: '{n} من {m} طماطم', other: '{n} من {m} طماطمة' }, goalDone: 'تحقق هدف اليوم ★', streakTip: { by: 'd', one: 'السلسلة: يوم واحد حققت فيه هدفك', two: 'السلسلة: يومان متتاليان حققت فيهما هدفك', few: 'السلسلة: {d} أيام متتالية حققت فيها هدفك', other: 'السلسلة: {d} يومًا متتاليًا حققت فيها هدفك' },
    nGoalT: 'تحقق هدف اليوم! ★', nGoalB: 'ربحت طماطمة ذهبية. استمتع باستراحتك.', nGoalStreak: { by: 'd', two: 'ربحت طماطمة ذهبية. يومان متتاليان!', few: 'ربحت طماطمة ذهبية. {d} أيام متتالية!', other: 'ربحت طماطمة ذهبية. {d} يومًا متتاليًا!' },
    gTitle: 'حديقتك', gSub: 'كل طماطمة زرعتها بتركيزك', gTotal: 'الطماطم', gGolden: 'الطماطم الذهبية', gGoldenU: 'أيام حققت فيها هدفك',
    gStreak: 'السلسلة الحالية', gBest: 'أطول سلسلة', gKeep: 'حقق هدف اليوم لتستمر', gStart: 'حقق هدفك اليومي لتبدأ سلسلة', gMetToday: 'حققت هدف اليوم', gRecord: 'رقمك القياسي', days: '{n} أيام', day1: 'يوم واحد',
    gToday: 'اليوم', gGoalNote: 'هدف اليوم: {n}', gTodayDone: 'تحقق الهدف. ربحت طماطمة ذهبية!', gLeft: 'باقي {n} للطماطمة الذهبية', gGoldTip: 'حقق هدفك لتصبح هذه ذهبية',
    gCalendar: 'آخر 6 أشهر', gCalendar3: 'آخر 3 أشهر', gDays: { few: 'آخر {n} أيام', other: 'آخر {n} يومًا' }, gAllMiles: 'اعرض كل الإنجازات', gShowMore: { one: 'اعرض يومًا آخر', two: 'اعرض يومين آخرين', few: 'اعرض {n} أيام أخرى', other: 'اعرض {n} يومًا آخر' }, gCalSub: 'اللون الأفتح يعني طماطم أكثر', gLess: 'أقل', gMore: 'أكثر', gGoalMet: 'تحقق الهدف', gNone: 'لا طماطم',
    gHarvest: 'الحصاد', gHarvestSub: 'أيامك الأخيرة', gEmptyT: 'حديقتك فارغة', gEmptyB: 'أنهِ أول جلسة تركيز لتزرع أول طماطمة.',
    sGoal: 'هدف اليوم', unitPomos: 'طماطم', sOpenGarden: 'افتح حديقتك',
    oTimer: 'المؤقت', oNextSession: 'هناك جلسة تعمل الآن. تُطبَّق الأوقات الجديدة من الجلسة التالية.', cancel: 'إلغاء', undo: 'تراجع',
    oAllAdded: 'أضفت كل الاقتراحات.', oNoQuotes: 'أضف جملة تحفّزك، وستظهر في صفحة الحظر.',
    oAlready: '{d} محظور بالفعل.', oCovered: '{d} محظور بالفعل ضمن {c}.', oRemoved: 'حُذف {d}', oQuoteRemoved: 'حُذف الاقتباس',
    oQuoteDup: 'أضفت هذا الاقتباس من قبل.', oClear: 'مسح', oCleared: 'تم مسح التقدّم', oReset: 'إعادة', oResetDone: 'أُعيدت الإعدادات',
    tabTimer: 'المؤقت', tabGarden: 'الحديقة', tabSettings: 'الإعدادات', tipLeft: '{p} · باقي {t}',
    taskPh: 'على ماذا تعمل الآن؟', taskSet: 'تعمل على: {t}', blockThis: 'احظر {d}', oAdded: 'أُضيف {d}',
    sOverlay: 'المؤقت على المواقع', sOverlayOn: 'أظهر مؤقتًا صغيرًا على المواقع', sOverlayHint: 'مرّر الماوس عليه للإيقاف المؤقت، أو اضغطه لفتح الإضافة. يختفي مع الفيديو بملء الشاشة.',
    sOverlayAsk: 'يطلب منك المتصفح مرة واحدة السماح بالوصول إلى المواقع، حتى يظهر المؤقت عليها. لا يُقرأ أي شيء من الصفحات.', oOverlayNo: 'يحتاج المؤقت إلى الوصول إلى المواقع ليظهر عليها.', pServerPerm: 'اسمح بالوصول إلى هذا الخادم حتى تُرسل التنبيهات إليه.',
    sOverlayPos: 'الركن', posBR: 'أسفل اليمين', posBL: 'أسفل اليسار', posTR: 'أعلى اليمين', posTL: 'أعلى اليسار',
    sKeys: 'اختصارات لوحة المفاتيح', kOpen: 'افتح المؤقت', kToggle: 'ابدأ أو أوقف من أي تبويب', kSpace: 'ابدأ أو أوقف وهذه الصفحة مفتوحة', kSpaceKey: 'مسافة', kNotSet: 'غير محدد', kChange: 'غيّر الاختصارات',
    sBackup: 'نسخة احتياطية', sBackupHint: 'احفظ إعداداتك وتقدّمك في ملف، أو انقلها إلى متصفح آخر.', sExport: 'احفظ نسخة', sImport: 'استعد نسخة',
    impBad: 'هذا الملف ليس نسخة احتياطية من بيكسل بومودورو.', impAsk: 'استعادة هذه النسخة؟', impBody: 'تُستبدل إعداداتك بإعدادات الملف، وتُدمج أيامه مع تقدّمك.', impYes: 'استعادة', impDone: 'تمت استعادة النسخة', expDone: 'تم حفظ النسخة',
    goTimer: 'انتقل إلى المؤقت', statsMore: 'اعرض الكل في حديقتك', gTasks: 'عملت على',
    wT: 'انتهت الاستراحة. عُد الآن! 🍅', wTitle: 'انتهت الاستراحة!', wAway: 'أنت بعيد منذ', wBack: 'عدت. ابدأ التركيز', wBackOnly: 'عدت',
    wFocusOn: 'بدأ التركيز بالفعل. كل دقيقة مهمة.', wSnooze: '5 دقائق أخرى (مرة واحدة فقط)', wGoalLeft: 'باقي {n} اليوم للطماطمة الذهبية', wGoalDone: 'حققت هدف اليوم ★ وواحدة أخرى تجعله أحلى.',
    wStreakRisk: { by: 'd', one: 'سلسلتك (يوم واحد) تنتهي الليلة إن لم تحقق هدفك.', two: 'سلسلتك (يومان) تنتهي الليلة إن لم تحقق هدفك.', few: 'سلسلتك ({d} أيام) تنتهي الليلة إن لم تحقق هدفك.', other: 'سلسلتك ({d} يومًا) تنتهي الليلة إن لم تحقق هدفك.' }, wStill: 'ما زلت في السرير؟ طماطمتك تنتظرك 🍅', wStill2: 'النداء الأخير! قم واضغط «ابدأ» ⏰',
    wL: ['السرير سيبقى في مكانه الليلة، أما هدفك فلن ينتظر.', 'عُدّ 5، 4، 3، 2، 1 وقم قبل أن تفكر.', 'اغسل وجهك بالماء البارد وعُد.', 'طماطمة واحدة أخرى فقط. واحدة.', 'أنت في المستقبل يراقبك، فاجعله فخورًا بك.', 'لم تصل إلى هنا لتتوقف عند استراحة.', 'التعب طبيعي، أما الاستلقاء فهو الفخ. اجلس.', 'دقيقتان من البدء خير من ساعة من الانتظار.'],
    nWarnT: 'باقي دقيقة على نهاية الاستراحة ⏳', nWarnB: 'قم الآن لتكون جاهزًا عند انتهائها.',
    sBack: 'إن كنت بعيدًا عند نهاية الاستراحة', sWake: 'نادِني لأعود', sWakeHint: 'إن لم يُلمس الجهاز لمدة دقيقة، تُفتح شاشة العودة وتتكرر النغمة بصوت أعلى كل مرة حتى تعود.',
    sWarn: 'نبّهني قبل نهاية الاستراحة بدقيقة', sPhone: 'نبّه هاتفي أيضًا', sPhoneHint: 'يستخدم تطبيق ntfy المجاني. يُرسَل نص التنبيه فقط عبر خادم ntfy.',
    p1: 'ثبّت تطبيق ntfy على هاتفك:', p2: 'في التطبيق اضغط + واشترك في هذا الموضوع:', p3: 'أرسل تجربة للتأكد من أنه يرن.',
    pCopy: 'نسخ', pCopied: 'تم النسخ', pTest: 'أرسل تجربة', pSent: 'أُرسلت. تفقد هاتفك.', pFail: 'تعذر الوصول إلى خادم ntfy. تحقق من الإنترنت.', pTestMsg: 'يعمل! سيرن هاتفك عند انتهاء الاستراحة. 🍅', pNew: 'موضوع جديد',
    sWakeFor: 'استمر في النداء لمدة', nMin: { few: '{n} دقائق', other: '{n} دقيقة' },
    pAgain: 'إن لم تعد، نبّه الهاتف مرة أخرى', pAgainHint: 'يتوقف بمجرد أن تلمس الجهاز.', pNever: 'لا تنبّه مرة أخرى', pEvery: { two: 'كل دقيقتين', few: 'كل {n} دقائق', other: 'كل {n} دقيقة' }, pEvery1: 'كل دقيقة', pTimes: { two: 'حتى مرتين', few: 'حتى {n} مرات', other: 'حتى {n} مرة' }, pTimes1: 'مرة واحدة أخرى',
    pServer: 'استخدم خادم ntfy خاصًا بك', pServerHint: 'فقط إن كان لديك خادم. في التطبيق اشترك في الموضوع على الخادم نفسه.', pServerBad: 'اكتب العنوان كاملًا، مثل https://ntfy.example.com', pServerOk: 'تم حفظ الخادم', save: 'حفظ', pDefault: 'استخدم ntfy.sh',
    sMyLines: 'رسائل العودة الخاصة بك', sMyLinesHint: 'تظهر في شاشة العودة وفي الإشعار وعلى هاتفك، مع الرسائل الجاهزة.', sLinePh: 'اكتب جملة تُخرجك من السرير',
    sOnlyMine: 'استخدم رسائلي فقط', oNoLines: 'لا توجد رسائل بعد. اكتب جملة تنفع معك.', oLineRemoved: 'حُذفت الرسالة', oLineDup: 'أضفت هذه الرسالة من قبل.'
  }
};

export function langOf(s) {
  if (s && (s.lang === 'en' || s.lang === 'ar')) return s.lang;
  const nav = (globalThis.navigator && navigator.language) || 'en';
  return nav.toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

const RULES = { en: new Intl.PluralRules('en'), ar: new Intl.PluralRules('ar') };

export function t(key, L = 'en', vars = {}) {
  let v = (STR[L] && STR[L][key]) ?? STR.en[key] ?? key;
  // Words that change with a number: "1 day", "3 days". Arabic has up to five forms.
  if (typeof v === 'object' && v.other) v = v[RULES[L].select(Number(vars[v.by || 'n']))] || v.other;
  for (const [k, x] of Object.entries(vars)) v = v.replaceAll('{' + k + '}', x);
  return v;
}

export function fmtSpent(ms, L) {
  const m = Math.round(ms / 60000), h = Math.floor(m / 60);
  return h ? t('hm', L, { h, m: m % 60 }) : t('mOnly', L, { m });
}

export const tList = (key, L) => { const v = (STR[L] && STR[L][key]) || STR.en[key]; return Array.isArray(v) ? v : [v]; };

// The lines that pull you back from a break: the built-in ones plus yours, or only yours.
export function wakeLines(s, L) {
  const mine = (s && Array.isArray(s.myLines) ? s.myLines : []).filter(x => typeof x === 'string' && x.trim());
  return mine.length && s.onlyMyLines ? mine : [...tList('wL', L), ...mine];
}

export const fmtPomos = (n, L) => n === 1 ? t('pomo1', L) : t('pomos', L, { n });

// Fills elements marked with data-i18n, data-i18n-ph and data-i18n-title.
export function applyI18n(root, L) {
  document.documentElement.lang = L;
  document.documentElement.dir = L === 'ar' ? 'rtl' : 'ltr';
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n, L); });
  // A placeholder disappears once you type, so it also becomes the field's name for screen readers.
  root.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh, L); if (![...(el.labels || [])].some(l => l.textContent.trim())) el.setAttribute('aria-label', el.placeholder); });
  root.querySelectorAll('[data-i18n-label]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nLabel, L)); });
  root.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = el.ariaLabel = t(el.dataset.i18nTitle, L); });
}

// Dates and times in the language of the app, also when the browser speaks another one.
export const localeOf = L => L === 'ar' ? 'ar-EG-u-nu-latn' : /^en/i.test((globalThis.navigator && navigator.language) || '') ? undefined : 'en';

// The time on the clock, like 6:44 PM.
export const fmtTime = (ms, L) => new Date(ms).toLocaleTimeString(localeOf(L), { hour: 'numeric', minute: '2-digit' });
