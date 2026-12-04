const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const pages = ['uslugi/index.html', ...fs.readdirSync(path.join(root, 'uslugi'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== 'dizayn-proekt')
  .map((entry) => `uslugi/${entry.name}/index.html`)];

test('every services page uses the shared v3 header, footer and stylesheet', () => {
  assert.equal(pages.length, 8);
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    assert.match(html, /<body class="v3-body v3-inner v3-services/, page);
    assert.match(html, /<header class="v3 hdr dark"/, page);
    assert.match(html, /<a href="\/uslugi\/" aria-current="page">Услуги<\/a>/, page);
    assert.match(html, /<footer class="v3 ftr" id="contacts" aria-label="Юридическая информация" data-page-footer>/, page);
    assert.match(html, /<main class="v3">/, page);
    assert.match(html, /\/assets\/v3\/services-v3\.css\?v=/, page);
    assert.doesNotMatch(html, /preview-header|preview-footer|uslugi\/styles\.css|\.\.\/styles\.css|specialty\.css/, page);
    assert.equal((html.match(/<!-- Pixel Victory -->/g) || []).length, 1, page);
    assert.match(html, /window\.VERH_LEAD_ENDPOINT = "https:\/\/functions\.yandexcloud\.net\//, page);
  }
});

test('service pages keep the lead form, captcha, phone mask and mobile bar hooks', () => {
  for (const page of pages.filter((p) => p !== 'uslugi/index.html')) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    for (const src of ['/assets/js/smartcaptcha.js', '/assets/vendor/inputmask-5.0.9.min.js', '/assets/js/phone-input.js', '/assets/js/lead-support.js', '../script.js']) {
      assert.ok(html.includes(`<script src="${src}`), `${page}: ${src}`);
    }
    assert.match(html, /<form class="service-form" data-service-form novalidate>/, page);
    assert.match(html, /data-form-status/, page);
    assert.match(html, /<div class="v3 mobile-actions" data-mobile-actions>/, page);
    assert.match(html, /data-scroll-lead/, page);
  }
});

test('design-project card on the services hub leads to the live design landing', () => {
  const hub = fs.readFileSync(path.join(root, 'uslugi/index.html'), 'utf8');
  assert.equal((hub.match(/href="\/design\/\?city=krasnodar"/g) || []).length, 3);
  assert.doesNotMatch(hub, /href="dizayn-proekt\/"/);
});
