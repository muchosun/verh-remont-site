const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const pages = ['privacy.html', 'consent.html', 'contract.html', 'design/privacy.html', 'design/consent.html', 'design/contract.html'];

test('legal pages use the shared v3 shell and stay out of the index', () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    assert.match(html, /<meta name="robots" content="noindex, follow" \/>/, page);
    assert.match(html, /<body class="v3-body v3-inner v3-legal">/, page);
    assert.match(html, /<header class="v3 hdr dark"/, page);
    assert.match(html, /<main class="v3"><div class="wrap legal-wrap">\s*<article class="legal-document">/, page);
    assert.match(html, /<footer class="v3 ftr" id="contacts"/, page);
    assert.match(html, /\/assets\/v3\/legal-v3\.css\?v=/, page);
    assert.doesNotMatch(html, /legal-pages\.css|legal-page-header|legal-page-footer/, page);
    assert.match(html, /ИНН 234207648329/, page);
  }
});

test('legacy stylesheets replaced by the v3 ones are gone', () => {
  for (const file of ['legal-pages.css', 'design/legal-pages.css', 'uslugi/specialty.css']) {
    assert.equal(fs.existsSync(path.join(root, file)), false, file);
  }
});
