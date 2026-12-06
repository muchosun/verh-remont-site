const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const homeJs = fs.readFileSync(path.join(root, 'assets/v3/home-v3.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'assets/v3/home-v3.css'), 'utf8');
const liveCss = fs.readFileSync(path.join(root, 'assets/v3/home-v3-live.css'), 'utf8');

const header = html.slice(html.indexOf('<header class="v3 hdr'), html.indexOf('</header>'));
const main = html.slice(html.indexOf('<main class="v3">'), html.indexOf('</main>'));

test('header follows the design package: six links, messengers and one quiz CTA', () => {
  const nav = header.slice(header.indexOf('<nav class="hdr__nav"'), header.indexOf('</nav>'));
  assert.deepEqual([...nav.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map(m => `${m[1]} ${m[2]}`),
    ['#tariffs Тарифы', '#projects Объекты', '#reels Видео', '#services Услуги', '#payments Оплата', '/stati/ Статьи']);
  assert.match(header, /href="https:\/\/max\.ru\/id234207648329_biz"/);
  assert.match(header, /class="hdr__phone" href="tel:\+79182383059" data-tel-track/);
  assert.equal((header.match(/data-quiz-open/g) || []).length, 2, 'desktop CTA and mobile menu CTA');
  assert.doesNotMatch(html, /data-theme-toggle/);
});

test('every section the analytics and anchors rely on still exists', () => {
  for (const id of ['top', 'projects', 'reels', 'tariffs', 'design-gift', 'payments', 'services', 'reviews', 'contacts']) {
    assert.match(main, new RegExp(`<section[^>]*id="${id}"`), id);
  }
  assert.match(main, /id="materials"/);
  assert.match(main, /id="calc"/);
});

test('first screen keeps the A/B headline hooks and starts the live quiz on the apartment question', () => {
  assert.match(main, /class="v3-hero__h1 hero-headline"/);
  assert.match(main, /data-hero-variant="control"/);
  assert.match(main, /data-hero-variant="trust"/);
  assert.deepEqual([...main.matchAll(/data-hero-apartment="([^"]+)"/g)].map(m => m[1]), ['Новостройка', 'Вторичка']);
  const handler = script.slice(script.indexOf('document.querySelectorAll("[data-hero-apartment]")'), script.indexOf('document.querySelectorAll("[data-tel-track]")'));
  assert.ok(handler.length > 0);
  assert.ok(handler.indexOf('openQuiz(button)') < handler.indexOf('trackMetricGoal("quiz_apartment_selected"'), 'quiz_open fires before quiz_apartment_selected');
  assert.match(handler, /setStep\(1\)/);
  assert.match(handler, /event\.isTrusted === false/);
});

test('live lead flow, gallery, reviews and tariff hooks are kept', () => {
  assert.match(html, /<div class="quiz-modal" id="quiz-modal"/);
  assert.match(html, /<form class="lead-form" id="lead-form" data-phone-flow="phone_last">/);
  assert.match(html, /window\.VERH_LEAD_ENDPOINT = "https:\/\/functions\.yandexcloud\.net\//);
  assert.match(main, /data-project-gallery/);
  assert.deepEqual([...main.matchAll(/data-tariff-open="([a-z]+)"/g)].map(m => m[1]), ['cosmetic', 'standard', 'comfort', 'lux']);
  assert.ok((html.match(/data-call-button/g) || []).length >= 2);
  assert.match(html, /data-mobile-call/);
  assert.match(main, /data-callback-open>Написать в мессенджер</);
});

test('analytics recognises the new header, mobile bar and video section', () => {
  assert.match(script, /closest\("\.mobile-sticky-cta, \.mbar"\) \? "mobile_sticky" : element\?\.closest\("\.site-header, \.hdr"\) \? "header"/);
  assert.match(script, /section:\["top", "projects", "reels",/);
});

test('design stylesheet is scoped so the live quiz modal keeps its own tokens', () => {
  assert.doesNotMatch(css, /:root\{--ink/);
  assert.match(css, /^[\s\S]*\.v3\{--ink: #0f0e0c/);
  assert.doesNotMatch(css, /\.hero[_ {.:]/, 'package .hero classes are renamed to .v3-hero');
  assert.doesNotMatch(css, /data-astro-cid/);
  assert.match(liveCss, /body\.show-sticky-cta:not\(\.modal-open\) \.v3\.mbar/);
  const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1]);
  assert.equal(links.at(-1), 'assets/v3/home-v3-live.css?v=20261206-rent-photo');
  assert.match(html, /<script src="assets\/v3\/home-v3\.js\?v=20261204-v3" defer><\/script>/);
});

test('video block plays previews only when visible and opens the full clip in a dialog', () => {
  assert.match(homeJs, /IntersectionObserver/);
  assert.match(homeJs, /prefers-reduced-motion/);
  assert.match(homeJs, /showModal/);
  for (const n of [1, 2, 3, 4, 5, 6]) {
    for (const file of [`assets/v3/video/reel${n}.mp4`, `assets/v3/video/reel${n}-preview.mp4`, `assets/v3/img/reel${n}.webp`]) {
      assert.ok(fs.existsSync(path.join(root, file)), file);
      assert.match(main, new RegExp(file.replace(/[.]/g, '\\.')));
    }
  }
});

test('owner feedback 4.12: no gallery filters or counters, short tariffs, reviews as a carousel', () => {
  assert.doesNotMatch(main, /data-project-filter/);
  assert.doesNotMatch(main, /projects-privacy|Адреса квартир не публикуем/);
  assert.match(main, /data-project-count hidden/);
  assert.equal((main.match(/<details class="tar__more">/g) || []).length, 4);
  assert.equal((main.match(/data-tariff-open="[a-z]+">Рассчитать стоимость</g) || []).length, 4);
  assert.doesNotMatch(main, /maps-reviews-widget/);
  assert.equal((main.match(/<article class="rv">/g) || []).length, 8);
  assert.match(main, /data-reviews-track/);
  assert.match(main, /assets\/v3\/img\/telegram\.svg/);
  assert.doesNotMatch(html, /fill="#2AABEE"><\/circle>/, 'hand-drawn Telegram icon is gone');
  assert.match(main, /<small>Ремонт от<\/small><b>6 000 <span>₽\/м²<\/span><\/b>/);
});

test('every local image on the page exists', () => {
  const srcs = [...html.matchAll(/(?:src|srcset|data-src|poster)="((?:assets|v14)\/[^"?]+)/g)].map(m => m[1]).concat([...html.matchAll(/data-review-photos="([^"]+)"/g)].flatMap(m => m[1].split(' ')));
  for (const src of new Set(srcs)) assert.ok(fs.existsSync(path.join(root, src)), src);
});

test('automatic callback prompt waits while the first-screen quiz card is on screen', () => {
  const schedule = script.slice(script.indexOf('function heroQuizInView()'), script.indexOf('function selectedCallbackChannel()'));
  assert.match(schedule, /document\.querySelector\("#calc"\)/);
  assert.ok(schedule.indexOf('if (heroQuizInView())') < schedule.indexOf('showCallbackPrompt();'), 'checked before showing');
  assert.match(schedule, /if \(heroQuizInView\(\)\) \{\s*scheduleCallbackPrompt\(\d+\);\s*return;/);
});

test('rental repair offer sits under the four tariffs and links to its landing', () => {
  const tariffs = main.slice(main.indexOf('id="tariffs"'), main.indexOf('id="design-gift"'));
  assert.equal((tariffs.match(/<article class="tar[ "]/g) || []).length, 4, 'still four tariff cards');
  assert.match(tariffs, /class="rent dark"/);
  assert.match(tariffs, /17 000 ₽\/м²/);
  assert.match(tariffs, /работы и материалы вместе/);
  assert.match(tariffs, /href="\/arenda-remont\/"/);
});
