const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
const js=fs.readFileSync(path.join(root,'remont-kvartir/quiz.js'),'utf8');
const html=fs.readFileSync(path.join(root,'remont-kvartir/index.html'),'utf8');
const helpers=js.slice(js.indexOf('function parseDimensions('),js.indexOf('function nextStepIndex('));
const drafting=js.slice(js.indexOf('function referenceBrief('),js.indexOf('async function submit(){'));
function fixture({phone='+7 (901) 234-56-78',consent=true,step=4,area='58',submitted=false,saved={status:'draft_saved'}}={}){
  const captures=[],goals=[],timers=[];
  const state={step,submitted,sending:false,phone,name:' Иван ',consent,draftPhones:[],answers:{city:'krasnodar',property:'resale',rooms:'2',area,ceiling:'',repair:'capital',scope:'full',channels:['max']}};
  const c={state,steps:[{id:'property'},{id:'dimensions'},{id:'repair'},{id:'scope'},{id:'contact'}],remember(){},location:{href:'https://verhremont.ru/remont-kvartir/?utm_source=yandex'},
    form:{elements:{website:{value:''}}},track:(name,params)=>goals.push({name,params}),
    setTimeout:(fn,ms)=>{timers.push({fn,ms});return timers.length;},clearTimeout(){},
    window:{VERH_LEAD_ENDPOINT:'https://endpoint.invalid',VerhLead:{source:()=>({href:'https://verhremont.ru/remont-kvartir/?utm_source=yandex'})},
      VerhRepairDraft:{capture:async(endpoint,payload)=>{captures.push({endpoint,payload});return saved;}}}};
  vm.runInNewContext('var draftTimer;'+helpers+drafting+'this.saveDraft=saveDraft;this.scheduleDraft=scheduleDraft;',c);
  return{c,state,captures,goals,timers,flush:()=>new Promise(r=>setImmediate(r))};
}
test('page loads the draft module before the quiz',()=>{
  const draft=html.indexOf('../assets/js/repair-draft.js?v='),quiz=html.indexOf('<script defer src="quiz.js?v=');
  assert(draft>0&&quiz>draft);
});
test('complete number with consent on the contact step saves one draft with answers, not on repeat',async()=>{
  const f=fixture();f.c.saveDraft();f.c.saveDraft();await f.flush();
  assert.equal(f.captures.length,1);
  const p=f.captures[0].payload;
  assert.equal(p.phone,'+79012345678');assert.equal(p.consent,true);assert.equal(p.name,'Иван');
  assert.deepEqual(JSON.parse(JSON.stringify(p.referenceBrief)),{city:'krasnodar',property:'resale',rooms:'2',area:58,ceiling:'',repair:'capital',scope:'full',channels:['max']});
  assert.deepEqual(f.goals.map(g=>g.name),['repair_draft_saved']);
  assert.doesNotMatch(JSON.stringify(f.goals),/9012345678/);
});
for(const [label,options] of [['without consent',{consent:false}],['with a partial number',{phone:'+7 901 234'}],['before the contact step',{step:3}],['after submission',{submitted:true}],['without a valid area',{area:''}]])
  test('no draft '+label,async()=>{const f=fixture(options);f.c.saveDraft();await f.flush();assert.equal(f.captures.length,0);assert.equal(f.goals.length,0);});
test('a changed number saves a second draft, a third is never sent',async()=>{
  const f=fixture();f.c.saveDraft();f.state.phone='+79012345679';f.c.saveDraft();f.state.phone='+79012345670';f.c.saveDraft();await f.flush();
  assert.deepEqual(f.captures.map(x=>x.payload.phone),['+79012345678','+79012345679']);
});
test('failed draft reports the failure goal only',async()=>{
  const f=fixture({saved:null});f.c.saveDraft();await f.flush();assert.deepEqual(f.goals.map(g=>g.name),['repair_draft_failed']);
});
test('typing a number waits four seconds before saving',()=>{
  const f=fixture();f.c.scheduleDraft();assert.equal(f.timers.length,1);assert.equal(f.timers[0].ms,4000);assert.equal(f.captures.length,0);
});
test('abandoning the quiz or the page saves immediately, explicit submit cancels the timer and links the draft',()=>{
  assert.match(js,/dialog\.addEventListener\('close',\(\)=>\{clearAuto\(\);saveDraft\(\);/);
  assert.match(js,/window\.addEventListener\('pagehide',saveDraft\);/);
  assert.match(js,/visibilityState==='hidden'\)saveDraft\(\)/);
  assert.match(js,/clearDraft\(\);state\.sending=true;/);
  assert.match(js,/const draftReceipt=state\.draftPhones\.length\?await window\.VerhRepairDraft\?\.receipt\(\):undefined;/);
  assert.match(js,/\.\.\.\(draftReceipt\?\{draftReceipt\}:\{\}\)\};/);
});
test('contact step tells the visitor that answers are saved after the number is typed',()=>{
  assert.match(js,/const draftNote='Номер и ответы сохраняются сразу после ввода\.';/);
  const block=js.slice(js.indexOf("else if(step.id==='contact'){"),js.indexOf('}else{',js.indexOf("else if(step.id==='contact'){")));
  // The notice is part of the consent text, next to the box the visitor ticks.
  const consent=block.slice(block.indexOf('name="personal_data_consent"'),block.indexOf('</label>',block.indexOf('name="personal_data_consent"')));
  assert(consent.includes('${esc(draftNote)}'));
});
