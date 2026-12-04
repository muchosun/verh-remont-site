const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),css=fs.readFileSync(path.join(root,'header-v2.css'),'utf8');
const header=html.slice(html.indexOf('<header class="site-header'),html.indexOf('</header>'));
const footer=html.slice(html.indexOf('<footer class="legal-footer"'),html.indexOf('</footer>'));
test('header is one row: logo, five sections in page order, MAX and one quiz CTA',()=>{
  assert.match(header,/class="site-header site-header--v2"/);
  assert.deepEqual([...header.matchAll(/<a href="(#\w+)">([^<]+)<\/a>/g)].map(m=>m[1]+' '+m[2]),['#projects Объекты','#tariffs Тарифы','#services Услуги','#reviews Отзывы','#contacts Контакты']);
  assert.match(header,/class="header-messenger" href="https:\/\/max\.ru\/id234207648329_biz"/);
  assert.equal((header.match(/data-quiz-open/g)||[]).length,1);
  assert.doesNotMatch(header,/data-theme-toggle|white-on-black/);
});
test('links and theme switch removed from the header stay reachable in the footer',()=>{
  assert.match(footer,/<a href="#payments">Порядок оплаты<\/a>/);assert.match(footer,/<a href="\/stati\/">Статьи<\/a>/);
  assert.equal((html.match(/data-theme-toggle/g)||[]).length,1);assert.match(footer,/data-theme-toggle/);
  for(const id of ['projects','tariffs','services','reviews','contacts','payments'])assert.match(html,new RegExp(`<section[^>]*id="${id}"`));
});
test('header v2 stylesheet loads last and handles mobile, light theme and the old black logo block',()=>{
  const links=[...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(links.at(-1),'header-v2.css?v=20261204-header-v2');
  for(const rule of ['.site-header--v2::before','@media (max-width: 980px)','@media (max-width: 720px)','.header-messenger__long','html[data-theme="light"] .site-header--v2 .brand img'])assert(css.includes(rule),rule);
});
