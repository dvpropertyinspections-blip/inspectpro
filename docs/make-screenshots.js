// Makes the screenshots shown in README.md and on the download page.
// Run by .github/workflows/docs-screenshots.yml (or locally: npm i playwright && npx playwright install chromium && node docs/make-screenshots.js)
const { chromium, devices } = require('playwright');
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..');
const out = path.join(__dirname, 'screenshots');
fs.mkdirSync(out, { recursive: true });
const url = f => 'file://' + path.join(root, f);

async function prep(page) {
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    addDemo();
    DB.company.email = 'info@dvpropertyinspections.ca'; DB.company.phone = '780-555-0100';
    DB.payments.stripe = 'https://buy.stripe.com/example'; DB.payments.etransfer = 'pay@dvpropertyinspections.ca';
    // finish one report nicely for the report screenshots
    const i = DB.inspections.find(x => x.report && x.published) || DB.inspections.find(x => x.report);
    i.weather = 'Partly cloudy, 4°C, wind 12 km/h'; save();
    window.__rid = i.id;
    window.__open = DB.inspections.find(x => x.report && !x.published)?.id || i.id;
  });
  await page.waitForTimeout(300);
}
const shot = (page, name, full) => page.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); const h = document.querySelector('#vhint'); if (h && /Listening/.test(h.textContent)) h.textContent = 'Tap the mic and describe what you see — results appear instantly.'; document.querySelectorAll('.mic-on').forEach(b => b.classList.remove('mic-on')); }).then(() => page.screenshot({ path: path.join(out, name + '.png'), fullPage: !!full })).then(() => console.log('saved', name));
const go = (page, h) => page.evaluate(h => { location.hash = '#/' + h; render(); scrollTo(0, 0); }, h).then(() => page.waitForTimeout(350));

(async () => {
  const browser = await chromium.launch();
  /* ---------------- desktop ---------------- */
  const d = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  d.on('dialog', x => x.accept(''));
  await d.goto(url('desktop/app/index.html')); await prep(d);
  await go(d, 'dashboard'); await shot(d, 'desktop-dashboard');
  await d.evaluate(() => { UI.filter = 'all'; }); await go(d, 'inspections'); await shot(d, 'desktop-inspections');
  await d.evaluate(() => newInspection()); await d.waitForTimeout(300);
  await d.fill('[name=address]', '125 Signal Rd'); await d.fill('[name=city]', 'Fort McMurray'); await d.fill('[name=sqft]', '2400'); await d.waitForTimeout(200);
  await shot(d, 'desktop-new-inspection');
  await d.evaluate(() => go('inspection/' + __open)); await d.waitForTimeout(300); await shot(d, 'desktop-inspection');
  await d.evaluate(() => { UI.rsec = 1; UI.ritem = 0; go('report/' + __open); }); await d.waitForTimeout(400); await shot(d, 'desktop-report-writer');
  await d.evaluate(() => voicePanel(__open)); await d.fill('#vq', 'missing shingles at the back about 400 dollars'); await d.waitForTimeout(500); await shot(d, 'desktop-voice-search');
  await d.evaluate(() => closeModal());
  await d.evaluate(() => go('view/' + __rid)); await d.waitForTimeout(400); await shot(d, 'desktop-report');
  await d.evaluate(() => go('repair/' + __rid)); await d.waitForTimeout(300); await d.evaluate(() => { allDefects(insp(__rid)).forEach(x => UI.rr[x.p.id] = true); render(); }); await shot(d, 'desktop-repair-request');
  await d.evaluate(() => { const i = DB.inspections.find(x => pricing(x).due > 0); payModal(i.id); }); await d.waitForTimeout(300); await shot(d, 'desktop-payments'); await d.evaluate(() => closeModal());
  await d.evaluate(() => { const i = DB.inspections.find(x => !x.agreementSigned && x.clients.length); signModal(i.id); }); await d.waitForTimeout(300); await shot(d, 'desktop-contract-signing'); await d.evaluate(() => closeModal());
  await go(d, 'calendar'); await shot(d, 'desktop-calendar');
  await go(d, 'templates'); await shot(d, 'desktop-templates');
  await d.evaluate(() => { UI.ctab = 'agent'; }); await go(d, 'contacts'); await shot(d, 'desktop-contacts');
  await go(d, 'metrics'); await d.waitForTimeout(300); await shot(d, 'desktop-metrics');
  await d.evaluate(() => { UI.atab = 'outbox'; }); await go(d, 'automations'); await shot(d, 'desktop-automations');
  await d.evaluate(() => { UI.atab = 'rules'; }); await go(d, 'automations'); await shot(d, 'desktop-automation-rules');
  for (const [t, n] of [['agreements', 'desktop-contract-editor'], ['payments', 'desktop-stripe-settings'], ['website', 'desktop-website-booking'], ['services', 'desktop-services-fees']]) { await d.evaluate(t => { UI.stab = t; }, t); await go(d, 'settings'); await shot(d, n); }
  const booking = await d.evaluate(() => bookingPage());
  const b = await browser.newPage({ viewport: { width: 1100, height: 1300 } }); await b.setContent(booking); await b.fill('[name=sqft]', '2300'); await b.waitForTimeout(200);
  await b.screenshot({ path: path.join(out, 'booking-page.png') }); console.log('saved booking-page');
  /* ---------------- mobile ---------------- */
  const ctx = await browser.newContext({ ...devices['Pixel 7'] });
  const m = await ctx.newPage(); m.on('dialog', x => x.accept(''));
  await m.goto(url('mobile/www/index.html')); await prep(m);
  await go(m, 'dashboard'); await shot(m, 'mobile-dashboard');
  await go(m, 'inspections'); await shot(m, 'mobile-inspections');
  await m.evaluate(() => go('inspection/' + __open)); await m.waitForTimeout(300); await shot(m, 'mobile-inspection');
  await m.evaluate(() => { UI.mview = 'sections'; go('report/' + __open); }); await m.waitForTimeout(300); await shot(m, 'mobile-report-sections');
  await m.evaluate(() => { UI.rsec = 1; UI.ritem = 0; UI.mview = 'item'; render(); }); await m.waitForTimeout(300); await shot(m, 'mobile-report-item');
  await m.evaluate(() => voicePanel(__open)); await m.fill('#vq', 'no gfci in the kitchen'); await m.waitForTimeout(500); await shot(m, 'mobile-voice-search'); await m.evaluate(() => closeModal());
  await m.evaluate(() => go('view/' + __rid)); await m.waitForTimeout(400); await shot(m, 'mobile-report');
  await go(m, 'more'); await shot(m, 'mobile-more');
  await m.evaluate(() => { UI.atab = 'outbox'; }); await go(m, 'automations'); await shot(m, 'mobile-automations');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
