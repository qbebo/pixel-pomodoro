// Settings live in the main page now; this opens it on the Settings tab.
location.replace('app.html?full=1' + (location.search.includes('welcome') ? '&welcome=1' : '') + '#settings');
