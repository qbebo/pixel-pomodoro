// A steady half-second beat for the toolbar countdown. Workers keep their timers
// running even when the page that started them is hidden.
setInterval(() => postMessage(0), 500);
