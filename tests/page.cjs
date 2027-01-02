// For browser tests that don't need a service: accounts are on, so every menu shows as on the real site, and nothing outside this computer is loaded.
// require('./page.cjs') before the browser starts. Routes a test adds itself still win.
const { chromium } = require('playwright'), launch = chromium.launch.bind(chromium), CONFIG = "const CLOUD_CONFIG = { url: 'https://service.invalid', key: 'test' };";
const ready = async p => { await p.route(u => /^https?:$/.test(u.protocol) && !['localhost', '127.0.0.1'].includes(u.hostname), r => r.abort()); await p.route('**/js/cloud-config.js', r => r.fulfill({ contentType: 'text/javascript', body: CONFIG })); return p; };
chromium.launch = async (...a) => { const b = await launch(...a), page = b.newPage.bind(b), context = b.newContext.bind(b); b.newPage = async o => ready(await page(o)); b.newContext = async o => ready(await context(o)); return b; };
