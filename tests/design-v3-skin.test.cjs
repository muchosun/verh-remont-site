const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'design/index.html'), 'utf8');
const skin = fs.readFileSync(path.join(root, 'design/v3-skin.css'), 'utf8');

test('design landing loads the v3 skin last, after all of its own stylesheets', () => {
  const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
  assert.match(links.at(-1), /^v3-skin\.css\?v=/);
  assert.ok(links.some((href) => /fonts\.googleapis\.com\/css2\?family=Unbounded[^"]*Manrope/.test(href)));
  for (const own of ['styles.css', 'decora.css', 'dark.css', 'commercial.css']) {
    assert.ok(links.some((href) => href.includes(own)), own);
  }
});

test('design landing keeps its own header, brief quiz and city logic', () => {
  assert.match(html, /<header class="preview-header">/);
  assert.doesNotMatch(html, /class="v3 hdr|class="v3 ftr/);
  for (const hook of ['data-brief-version="3"', 'data-quiz-step="2"', 'data-city-input', 'id="gift" data-krasnodar-only hidden', 'data-turnstile', 'city.js?v=']) {
    assert.ok(html.includes(hook), hook);
  }
});

test('design skin only restyles with v3 tokens and never hides content', () => {
  assert.match(skin, /--accent: #e2b45c/);
  assert.match(skin, /--f-display: "Unbounded"/);
  assert.doesNotMatch(skin, /display:\s*none|[\s;{]order:|\[hidden\]|Georgia/);
});
