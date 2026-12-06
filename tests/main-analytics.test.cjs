const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const script = fs.readFileSync(path.join(__dirname,'../script.js'),'utf8');
// Evaluate the private helper in isolation; production does not export this API.
const code = script.slice(script.indexOf('const mainAnalytics ='),script.indexOf('\ndocument.documentElement')).replace('const mainAnalytics =','var analytics =');
function fixture({preview=false,hostname='verhremont.ru',protocol='https:',designLink='/design/?city=krasnodar',delayed=false}={}) {
  const goals=[],events={},sections=[{id:'top'},{id:'tariffs'}];
  const node = extra => ({dataset:{},events:{},closest:()=>null,addEventListener(name,fn){this.events[name]=(event={isTrusted:true})=>fn(event);},...extra});
  const link = raw => node({getAttribute:()=>raw,closest:s=>s==='section[id]'?{id:'contacts'}:null});
  const links=[link('tel:+79182383059'),link('https://max.ru/id234207648329_biz'),link('/uslugi/ukladka-laminata/?utm_source=qa'),link('#tariffs'),link('/privacy.html'),link(designLink)];
  const filter=node({dataset:{projectFilter:'comfort'}}),gallery=node({scrollLeft:0});
  let observer;
  const document={addEventListener:(name,fn)=>events[name]=fn,querySelector:()=>gallery,querySelectorAll:s=>({'a[href]':links,'[data-project-filter]':[filter],'main section[id]':sections})[s] || []};
  const timers=[];
  const collect=(id,method,name,params)=>goals.push({id,method,name,params});
  const window={VERH_PREVIEW:preview,ym:delayed?undefined:collect,setTimeout:fn=>{timers.push(fn);return timers.length;}};
  class IntersectionObserver {constructor(fn){this.fn=fn;this.removed=[];observer=this;}observe(){}unobserve(el){this.removed.push(el);}}
  const context={window,document,URL,location:{hostname,protocol,origin:'https://verhremont.ru',href:'https://verhremont.ru/'},IntersectionObserver,isQuizStep:()=>true,state:{maxStep:4}};
  vm.runInNewContext(code,context);
  return {window,analytics:context.analytics,goals,events,links,filter,gallery,sections,observer,context,timers,collect};
}
test('private helper records main landing without exporting a tracking API',()=>{
  const f=fixture();assert.equal(f.window.VerhMainAnalytics,undefined);assert.equal(f.goals.length,1);assert.equal(f.goals[0].name,'main_landing_view');assert.equal(f.goals[0].params.landing,'repair_main');
});
test('preview and file/localhost never emit diagnostics or paid goals',()=>{
  for(const options of [{preview:true},{protocol:'file:'},{hostname:'localhost'},{hostname:'127.0.0.1'}]){const f=fixture(options);f.analytics.track('quiz_lead_success');f.links[1].events.click();assert.equal(f.goals.length,0);}
});
test('allowlist strips phone, text, URL, area and arbitrary values',()=>{
  const f=fixture();f.analytics.track('quiz_submit_attempt',{phone:'+79012345678',task:'private',area:58,source:'https://private.invalid',tariff:'comfort',apartment:'Вторичка',placement:'hero',field:'private'});
  assert.deepEqual(JSON.parse(JSON.stringify(f.goals.at(-1).params)),{landing:'repair_main',flow:'phone_last_v1',tariff:'comfort',apartment_type:'resale',placement:'hero'});
  f.analytics.track('arbitrary');assert.equal(f.goals.length,2);
});
test('telephone clicks do not synthesize paid delivery or duplicate existing phone goals',()=>{
  const f=fixture();f.links[0].events.click();assert.equal(f.goals.length,1);
  f.links[1].events.click();assert.equal(f.goals.at(-1).name,'main_messenger_click');assert.equal(f.goals.at(-1).params.channel,'max');
});
test('service, anchor and legal links have bounded identifiers',()=>{
  const f=fixture();for(const link of f.links.slice(2))link.events.click();
  assert.equal(f.goals[1].params.service,'ukladka-laminata');assert.equal(f.goals[2].params.control,'tariffs');assert.equal(f.goals[3].params.control,'privacy');
});
test('native invalid field is captured before submit, without its value',()=>{
  const f=fixture();f.events.invalid({target:{name:'personal_data_consent',value:'private',closest:()=>({id:'lead-form'})}});
  assert.equal(f.goals.at(-1).name,'main_validation_error');assert.equal(f.goals.at(-1).params.field,'consent');assert.equal(f.goals.at(-1).params.step,4);assert.equal(JSON.stringify(f.goals).includes('private'),false);
});
test('current and legacy design links retain service analytics without paid goals',()=>{
  for(const designLink of ['/design/?city=krasnodar','/design','/uslugi/dizayn-proekt/']){
    const f=fixture({designLink});f.links.at(-1).events.click();
    assert.equal(f.goals.at(-1).name,'main_service_click');
    assert.equal(f.goals.at(-1).params.service,'dizayn-proekt');
    assert.equal(f.goals.some(x=>x.name==='quiz_lead_success'),false);
  }
});
test('section views deduplicate; project filter and scroll are diagnostics only',()=>{
  const f=fixture();f.observer.fn([{target:f.sections[1],isIntersecting:true}]);f.observer.fn([{target:f.sections[1],isIntersecting:true}]);
  assert.equal(f.goals.filter(x=>x.name==='main_section_view').length,1);
  f.filter.events.click();f.gallery.scrollLeft=80;f.gallery.events.scroll();f.gallery.events.scroll();assert.equal(f.goals.filter(x=>x.params.action==='project_scroll').length,1);assert.equal(f.goals.some(x=>x.name==='quiz_lead_success'),false);
});
test('gallery photo and view interactions never synthesize a paid delivery goal',()=>{
  const f=fixture();
  for(const dataset of [{projectPhoto:''},{projectView:'grid'}]) {
    f.events.click({isTrusted:true,target:{closest:selector=>selector.includes(dataset.projectView ? 'data-project-view' : 'data-project-photo') ? {dataset} : null}});
  }
  assert.equal(f.goals.at(-2).params.action,'project_photo');
  assert.equal(f.goals.at(-1).params.action,'project_view');
  assert.equal(f.goals.at(-1).params.control,'grid');
  assert.equal(f.goals.some(x=>x.name==='quiz_lead_success'),false);
});
test('tracking outage cannot affect page controls or delivered lead state',()=>{
  const f=fixture();f.window.ym=()=>{throw Error('offline');};assert.doesNotThrow(()=>f.links[1].events.click());
  const fn=script.slice(script.indexOf('function trackMetricGoal('),script.indexOf('\ntrackMetricGoal("hero_headline_exposure")'));
  vm.runInNewContext(fn+'\ntrackMetricGoal("quiz_lead_success");',{mainAnalytics:{track:()=>{throw Error('offline');}},window:{},location:{protocol:'https:',hostname:'verhremont.ru'}});
});
test('delivery goal remains inside confirmed delivery branch; step/close hooks do not emit it',()=>{
  const success=script.indexOf('trackMetricGoal(delivery.status === "sent" ? "quiz_lead_success"');
  assert.ok(success>script.indexOf('const [delivery] = await Promise.all'));
  const hooks=script.slice(script.indexOf('function closeQuiz()'),script.indexOf('function setArea('));
  assert.equal(hooks.includes('"quiz_lead_success"'),false);
  assert.match(script,/main_quiz_contact/);assert.match(script,/main_quiz_close/);
});
test('late Metrika receives queued events once in order, with sanitized parameters',()=>{
  const f=fixture({delayed:true});
  f.analytics.track('quiz_open');
  f.analytics.track('quiz_apartment_selected',{phone:'private',apartment:'Новостройка'});
  assert.equal(f.goals.length,0);
  f.window.ym=f.collect;f.timers.shift()();
  assert.deepEqual(f.goals.map(x=>x.name),['main_landing_view','quiz_open','quiz_apartment_selected']);
  assert.equal(JSON.stringify(f.goals).includes('private'),false);
  f.analytics.track('quiz_area_selected');
  assert.equal(f.goals.length,4);
});
test('unavailable Metrika queue expires and never blocks controls',()=>{
  const f=fixture({delayed:true});
  for(let i=0;i<65&&f.timers.length;i++) f.timers.shift()();
  f.window.ym=f.collect;f.analytics.track('quiz_open');
  assert.deepEqual(f.goals.map(x=>x.name),['quiz_open']);
});
test('submit click, native invalid events and submit count one attempt per action, never delivery',()=>{
  const f=fixture(),form={id:'lead-form',dataset:{}},button={form,disabled:false};
  f.events.click({target:{closest:()=>button}});
  f.events.invalid({target:{name:'phone',closest:()=>form}});
  f.events.invalid({target:{name:'personal_data_consent',closest:()=>form}});
  f.events.submit({target:form});
  assert.equal(f.goals.filter(x=>x.name==='quiz_submit_attempt').length,1);
  assert.equal(f.goals.filter(x=>x.name==='main_validation_error').length,2);
  f.timers.shift()();f.events.submit({target:form});
  assert.equal(f.goals.filter(x=>x.name==='quiz_submit_attempt').length,2);
  f.timers.shift()();form.dataset.sending='true';f.events.submit({target:form});
  assert.equal(f.goals.filter(x=>x.name==='quiz_submit_attempt').length,2);
  assert.equal(f.goals.some(x=>x.name==='quiz_lead_success'),false);
});
test('hidden and out of order quiz choices cannot emit phantom selection goals',()=>{
  for(const [selector,step,eventName] of [['[data-apartment]',0,'quiz_apartment_selected'],['[data-area]',1,'quiz_area_selected'],['[data-level]',2,'quiz_tariff_selected']]){
    const start=script.indexOf(`document.querySelectorAll("${selector}")`,script.indexOf('window.addEventListener("resize"'));
    const block=script.slice(start,script.indexOf('\n});',start)+4);
    let click,open=false;
    const goals=[],state={step},button={dataset:{apartment:'Новостройка',area:'58',level:'comfort'},addEventListener:(name,fn)=>{click=fn;}};
    vm.runInNewContext(block,{document:{querySelectorAll:()=>[button]},state,isQuizStep:n=>open&&state.step===n,tariffs:{comfort:{}},validateAreaDraft:()=>58,trackMetricGoal:name=>goals.push(name),resetLeadResult(){},render(){},setStep(n){state.step=n;},setArea(){}});
    click({isTrusted:true});assert.equal(goals.length,0);
    open=true;state.step=(step+1)%4;click({isTrusted:true});assert.equal(goals.length,0);
    state.step=step;click({isTrusted:false});assert.equal(goals.length,0);
    click({isTrusted:true});assert.deepEqual(goals,[eventName]);
  }
});
test('synthetic form and invalid events cannot create attempt or error goals',()=>{
  const f=fixture(),form={id:'lead-form',dataset:{}},button={form};
  f.events.click({isTrusted:false,target:{closest:()=>button}});
  f.events.submit({isTrusted:false,target:form});
  f.events.invalid({isTrusted:false,target:{name:'phone',closest:()=>form}});
  assert.deepEqual(f.goals.map(x=>x.name),['main_landing_view']);
  f.context.isQuizStep=()=>false;
  f.events.submit({isTrusted:true,target:form});
  assert.deepEqual(f.goals.map(x=>x.name),['main_landing_view']);
});
test('navigation rejects future, malformed and synthetic step requests',()=>{
  const start=script.indexOf('progressButtons.forEach((button) => {');
  const block=script.slice(start,script.indexOf('\n});',start)+4);
  let click,open=true;
  const state={maxStep:1},steps=[],button={dataset:{stepNav:'3'},addEventListener:(_,fn)=>click=fn};
  vm.runInNewContext(block,{progressButtons:[button],state,quizModal:{classList:{contains:()=>open}},setStep:n=>steps.push(n)});
  click({isTrusted:true});assert.deepEqual(steps,[]);
  button.dataset.stepNav='1';click({isTrusted:false});assert.deepEqual(steps,[]);
  button.dataset.stepNav='NaN';click({isTrusted:true});assert.deepEqual(steps,[]);
  button.dataset.stepNav='1';open=false;click({isTrusted:true});assert.deepEqual(steps,[]);
  open=true;click({isTrusted:true});assert.deepEqual(steps,[1]);
});
test('direct quiz submit before the contact step cannot call delivery',async()=>{
  const start=script.indexOf('leadForm.addEventListener("submit", async (event) => {');
  const block=script.slice(start,script.indexOf('\n});',start)+4);
  let submit,active=false,calls=0;
  const state={maxStep:0};
  vm.runInNewContext(block,{leadForm:{addEventListener:(_,fn)=>submit=fn},state,isQuizStep:()=>active,sendLeadToMax:()=>{calls++;}});
  await submit({isTrusted:true,preventDefault(){}});
  active=true;await submit({isTrusted:true,preventDefault(){}});
  state.maxStep=4;state.phoneConfirmed=true;await submit({isTrusted:false,preventDefault(){}});
  assert.equal(calls,0);
});
test('quiz source is isolated and has no inline event handlers or public helper script',()=>{
  assert.ok(script.startsWith('(() => {\n"use strict";'));
  assert.ok(script.trimEnd().endsWith('})();'));
  assert.equal(script.includes('window.VerhMainAnalytics'),false);
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  assert.equal(html.includes('assets/js/main-analytics.js'),false);
  assert.doesNotMatch(html,/\son(?:click|submit)\s*=/i);
});
test('rental repair link from the tariffs is a service click, not a paid goal',()=>{
  const f=fixture({designLink:'/arenda-remont/'});f.links.at(-1).events.click();
  assert.equal(f.goals.at(-1).name,'main_service_click');
  assert.equal(f.goals.at(-1).params.service,'arenda-remont');
  assert.equal(f.goals.some(x=>x.name==='quiz_lead_success'),false);
});
