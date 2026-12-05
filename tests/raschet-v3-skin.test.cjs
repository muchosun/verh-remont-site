const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'raschet-remonta/index.html'), 'utf8');
const skin = fs.readFileSync(path.join(root, 'raschet-remonta/v3-skin.css'), 'utf8');

test('calculator landing loads the v3 skin after its own stylesheet and the v3 fonts', () => {
  const base = html.indexOf('href="styles.css?v=');
  const layer = html.indexOf('href="v3-skin.css?v=');
  assert.ok(base > 0 && layer > base, 'v3-skin.css must come after styles.css');
  assert.match(html, /fonts\.googleapis\.com\/css2\?family=Unbounded[^"]*Manrope/);
  assert.doesNotMatch(html, /onest-cyrillic\.woff2/);
  assert.equal((html.match(/<!-- Pixel Victory -->/g) || []).length, 1);
});

test('calculator landing stays a standalone flow without the site header or footer', () => {
  assert.doesNotMatch(html, /class="v3 hdr|class="v3 ftr/);
  for (const hook of ['data-step="3"', 'data-step="7"', 'id="lead-form"', 'data-phone-flow="phone_last"', 'data-apartment="Новостройка"']) {
    assert.ok(html.includes(hook), hook);
  }
});

test('skin only restyles: it uses the v3 tokens and never hides or reorders steps', () => {
  assert.match(skin, /--accent: #e2b45c/);
  assert.match(skin, /--f-display: "Unbounded"/);
  assert.doesNotMatch(skin, /display:\s*none|order:|\[hidden\]/);
});
