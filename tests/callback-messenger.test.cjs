const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),js=fs.readFileSync(path.join(root,'script.js'),'utf8'),css=fs.readFileSync(path.join(root,'marketing-legal.css'),'utf8');
const prompt=html.slice(html.indexOf('<aside class="callback-prompt"'),html.indexOf('</aside>',html.indexOf('<aside class="callback-prompt"')));
test('prompt offers MAX first and checked, then Telegram and a call, before the phone and consent',()=>{
  assert.match(prompt,/Обсудим ремонт в мессенджере/);
  assert.match(prompt,/Не будем беспокоить звонками: напишем в MAX или Telegram, и спокойно обсудим вашу задачу\./);
  const values=[...prompt.matchAll(/name="contact_channel" value="(\w+)"( checked)?/g)].map(m=>m[1]+(m[2]?'*':''));
  assert.deepEqual(values,['max*','telegram','phone']);
  const order=['callback-prompt__channels','id="callback-phone"','personal_data_consent','type="submit"'].map(x=>prompt.indexOf(x));
  assert.deepEqual([...order].sort((a,b)=>a-b),order);assert(order.every(i=>i>0));
  assert.match(prompt,/<button type="submit">Напишите мне<\/button>/);
});
function fixture(checked){
  const c={callbackForm:{querySelector:()=>checked===undefined?null:{value:checked}}};
  vm.runInNewContext(js.slice(js.indexOf('const callbackChannels = {'),js.indexOf('};',js.indexOf('const callbackChannels = {'))+2)+js.slice(js.indexOf('function selectedCallbackChannel('),js.indexOf('document.querySelectorAll("[data-callback-open]")'))+'this.pick=selectedCallbackChannel;this.channels=callbackChannels;',c);
  return c;
}
test('selected channel is sent and drives button and confirmation text, unknown values fall back to MAX',()=>{
  assert.equal(fixture('telegram').pick(),'telegram');assert.equal(fixture('phone').pick(),'phone');
  assert.equal(fixture('fax').pick(),'max');assert.equal(fixture(undefined).pick(),'max');
  const ch=fixture('max').channels;
  assert.equal(ch.max.done,'Готово. Напишем в MAX на этот номер.');assert.equal(ch.telegram.done,'Готово. Напишем в Telegram на этот номер.');
  assert.equal(ch.phone.button,'Перезвоните мне');
  assert.match(js,/kind: "callback",\n      phone: normalizedPhone,\n      contactChannel,/);
  assert.match(js,/callbackStatus\.textContent = callbackChannels\[contactChannel\]\.done;/);
});
test('channel buttons are styled once for the dark prompt used in both themes and the radios stay keyboard reachable',()=>{
  for(const rule of ['.callback-prompt__channels {','.callback-prompt__channels input:checked + span','.callback-prompt__channels input:focus-visible + span'])assert(css.includes(rule),rule);
  assert.doesNotMatch(css,/callback-prompt__channels input\[type="radio"\] \{[^}]*display:\s*none/);assert.doesNotMatch(css,/data-theme="light"\] \.callback-prompt__channels/);
  assert.match(html,/marketing-legal\.css\?v=20261204-callback-messenger/);assert.match(html,/script\.js\?v=20261204-callback-messenger/);
});
