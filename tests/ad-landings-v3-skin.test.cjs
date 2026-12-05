const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const landings = {
  'remont-kvartir': ['id="quiz"', 'data-open-quiz', 'quiz.js?v=', 'repair-draft.js?v=', 'smartcaptcha.js?v='],
  'arenda-remont': ['data-open', 'app.js', 'lead-support.js', 'smartcaptcha.js?v='],
};

for (const [dir, hooks] of Object.entries(landings)) {
  const html = fs.readFileSync(path.join(root, dir, 'index.html'), 'utf8');
  const skin = fs.readFileSync(path.join(root, dir, 'v3-skin.css'), 'utf8');

  test(`${dir} loads the v3 skin right after its own stylesheet`, () => {
    const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
    const own = links.findIndex((href) => href.startsWith('style.css'));
    assert.ok(own >= 0, 'style.css');
    assert.match(links[own + 1] || '', /^v3-skin\.css\?v=/);
    assert.ok(links.some((href) => /fonts\.googleapis\.com\/css2\?family=Unbounded[^"]*Manrope/.test(href)));
    assert.doesNotMatch(html, /onest-cyrillic\.woff2/);
    assert.equal((html.match(/<!-- Pixel Victory -->/g) || []).length, 1);
  });

  test(`${dir} keeps its own standalone layout and lead hooks`, () => {
    assert.doesNotMatch(html, /class="v3 hdr|class="v3 ftr/);
    for (const hook of hooks) assert.ok(html.includes(hook), hook);
  });

  test(`${dir} skin only restyles with v3 tokens and never hides content`, () => {
    assert.match(skin, /--accent: #e2b45c/);
    assert.match(skin, /--f-display: "Unbounded"/);
    assert.doesNotMatch(skin, /display:\s*none|[\s;{]order:|\[hidden\]/);
  });
}
