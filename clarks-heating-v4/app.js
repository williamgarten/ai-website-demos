/* Clark's Heating v4: photo demo, request form, sample estimate, voice desk.
   Everything runs in this tab. Nothing is sent, stored or booked. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
const PHONE='(860) 346-1137',TEL='tel:+18603461137';
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const HAZARD=/\b(smell\w*|odou?rs?)\b.{0,24}\b(gas|propane|rotten)\b|\b(gas|propane)\b.{0,14}\b(smell\w*|leak\w*|odou?rs?)|carbon monoxide|\bco\b.{0,10}\b(alarm|detector)|on fire|\bsmoke\b/i;
const DANGER='Get everybody out of the house now. Leave the switches alone, and call 911 from outside. The heat can wait.';

/* phone bar steps aside for the hero buttons, the form and the footer */
{const seen=new Map(),io=new IntersectionObserver(es=>{es.forEach(e=>seen.set(e.target,e.isIntersecting));$('dock').classList.toggle('away',[...seen.values()].some(Boolean))});
 [$('heroActs'),$('request'),$('foot')].forEach(n=>io.observe(n))}

/* ── units, issues and invented sample numbers: parts low/high, labor hours low/high ── */
const UNITS={
 boiler:{name:'Boiler',re:/boiler|radiator|baseboard/i,issues:[
  ['No heat',/no heat|not heating|won.?t (start|fire|kick|come|turn)|quit|stopped|died|freezing/i,[60,340,1,3]],['Some rooms cold',/some|room|upstairs|downstairs|uneven|one zone|cold/i,[45,280,1,2.5]],['Leaking',/leak|drip|puddle|water on/i,[50,390,1.5,3]],['Needs a cleaning',/clean|tune|mainten|annual|check.?up/i,[25,65,1.5,2]]]},
 furnace:{name:'Furnace',re:/furnace|forced.?air|\bducts?\b|\bvents?\b/i,issues:[
  ['No heat',/no heat|not heating|won.?t (start|fire|kick|come|turn)|quit|stopped|died|freezing|cold/i,[60,290,1,2.5]],['Weak airflow',/weak|air.?flow|blow/i,[20,310,1,2.5]],['Strange noise',/nois|bang|rattl|squeal|grind|clank|loud/i,[30,360,1,3]],['Needs a cleaning',/clean|tune|mainten|annual|check.?up/i,[15,45,1,1.5]]]},
 water:{name:'Water heater',re:/water heater|hot water/i,issues:[
  ['No hot water',/no hot water|no heat|cold/i,[45,240,1,2]],['Leaking',/leak|drip|puddle|water on/i,[40,260,1,2.5]],['Runs out fast',/runs? out|running out|not enough/i,[30,210,1,2]],['Need a new one',/new|replac|install/i,[780,1500,3,4.5]]]},
 tank:{name:'Oil tank',re:/oil tank|fuel tank|\btank\b/i,issues:[
  ['Oil smell or leak',/smell|leak|drip|weep/i,[60,260,1,2.5]],['Gauge seems off',/gauge|stuck/i,[25,90,.5,1]],['Getting old',/old|rust|age/i,[10,40,.5,1]],['Something else',/$^/,[10,160,.5,2]]]}
};
const VISIT=119,RATE=125,AFTER=95,form=$('form'),f=form.elements;
const usd=n=>'$'+(Math.round(n/5)*5).toLocaleString('en-US'),exact=n=>'$'+n,span=(a,b)=>`${usd(a)} to ${usd(b)}`;
const unit=()=>UNITS[f.unit.value],issue=()=>unit().issues[+f.issue.value];
const r5=n=>Math.round(n/5)*5;
const estimate=()=>{const[a,b,c,d]=issue()[2],x=VISIT+($('after').checked?AFTER:0);return{parts:[a,b],labor:[r5(c*RATE),r5(d*RATE)],lo:x+a+r5(c*RATE),hi:x+b+r5(d*RATE)}};
const drawEstimate=()=>{const e=estimate(),row=(k,v)=>el('div',{},el('dt',{textContent:k}),el('dd',{textContent:v}));
 $('sum').textContent=`${exact(e.lo)} to ${exact(e.hi.toLocaleString('en-US'))}`;
 $('lines').replaceChildren(row('Coming out to look',exact(VISIT)),row('Parts',span(...e.parts)),row('Labor',span(...e.labor)),...($('after').checked?[row('After hours',exact(AFTER))]:[]))};
const drawIssues=(pick=0)=>{$('issues').replaceChildren(...unit().issues.map(([t],i)=>el('label',{},el('input',{type:'radio',name:'issue',value:i,checked:i===pick}),el('span',{textContent:t}))));drawEstimate()};
const setUnit=(k,pick=0)=>{f.unit.value=k;drawIssues(pick);reopen()};
$('units').addEventListener('change',()=>drawIssues());$('issues').addEventListener('change',drawEstimate);$('after').addEventListener('change',drawEstimate);
/* browsers can restore an old choice on reload */
drawIssues();
document.querySelectorAll('[data-unit]').forEach(a=>a.addEventListener('click',()=>setUnit(a.dataset.unit)));
const addNote=t=>{const n=$('notes');if(!n.value.includes(t))n.value=(n.value.trim()?n.value.trim()+'\n':'')+t};
const toForm=()=>{$('request').scrollIntoView({behavior:calm()?'auto':'smooth'});$('name').focus({preventScroll:true})};

/* ── sending the request ── */
const reopen=()=>{form.hidden=false;$('done').hidden=true};
const check=(id,ok)=>{const n=$(id);ok?n.removeAttribute('aria-invalid'):n.setAttribute('aria-invalid','true');$('e-'+id).hidden=ok;return ok};
const okName=()=>check('name',$('name').value.trim().length>0),okPhone=()=>check('phone',$('phone').value.replace(/\D/g,'').length>=10);
$('name').addEventListener('input',()=>{if($('name').hasAttribute('aria-invalid'))okName()});
$('phone').addEventListener('input',()=>{if($('phone').hasAttribute('aria-invalid'))okPhone()});
form.addEventListener('submit',e=>{e.preventDefault();const done=$('done');
 const danger=HAZARD.test($('notes').value);
 if(!danger){const a=okName(),b=okPhone();if(!a||!b){$(a?'phone':'name').focus();return}}
 const edit=el('button',{type:'button',className:'textbtn',textContent:'Change something'});edit.addEventListener('click',()=>{reopen();$('name').focus()});
 if(danger)done.replaceChildren(el('h3',{textContent:'Stop. Call 911 first.'}),el('p',{className:'serif',textContent:DANGER}),el('p',{},el('a',{className:'btn rust',href:'tel:911',textContent:'Call 911'})),edit);
 else{const est=estimate(),row=(k,v)=>el('div',{},el('dt',{textContent:k}),el('dd',{textContent:v})),note=$('notes').value.trim();
  done.replaceChildren(el('h3',{textContent:`All set, ${$('name').value.trim().split(/\s+/)[0]}.`}),el('p',{className:'tag',textContent:'Simulated demo'}),
   el('p',{className:'serif',textContent:'On the live site, this would be at the shop now. This one\'s a demo, so nothing was sent. If you need heat today, pick up the phone.'}),
   el('dl',{},row('Unit',unit().name),row('Problem',issue()[0]+($('after').checked?', after hours':'')),row('Call back',$('phone').value.trim()),...(note?[row('Notes',note)]:[]),row('Ballpark',`${exact(est.lo)} to ${exact(est.hi.toLocaleString('en-US'))} (sample pricing)`)),
   el('a',{className:'btn rust',href:TEL,textContent:'Call '+PHONE}),el('p',{},edit))}
 form.hidden=true;done.hidden=false;done.focus({preventScroll:true});$('request').scrollIntoView({behavior:calm()?'auto':'smooth'})});

/* ── photo demo ── */
const SHOTS={
 boiler:{file:'boiler',type:'Cast-iron boiler, hot water',age:'14 to 18 years',issue:1,alt:'Sample photo of a cast-iron boiler in a block-wall basement',look:$('rLook').textContent},
 water:{file:'water-heater',type:'Tank water heater',age:'9 to 12 years',issue:2,alt:'Sample photo of a white tank water heater in a basement corner',look:'Rust around the base, damp concrete, or a rumble when it heats. A rumble is usually sediment, and sometimes a flush takes care of it. Water coming from the tank itself is a different story.'},
 furnace:{file:'furnace',type:'Forced-air furnace',age:'12 to 16 years',issue:1,alt:'Sample photo of a forced-air furnace and its ductwork in a basement',look:'Start with the filter. If it\'s gray and furry, change it and give the furnace an hour. After that, listen for it lighting and quitting a few seconds later. That can be a dirty flame sensor, which is a cleaning.'}
};
{const shot=$('shot'),heat=$('heat'),box=$('overlay'),tabs=[...$('tabs').children];let kind='boiler',own=null;
 const overlay=async()=>{heat.hidden=true;if(!box.checked)return;const src=shot.src;shot.loading='eager';try{await shot.decode()}catch{return}if(!box.checked||shot.src!==src)return;drawHeat(heat,shot,own?null:kind);heat.hidden=false};
 const drop=()=>{if(own)URL.revokeObjectURL(own);own=null;$('ownNote').hidden=true};
 const pick=(k,focus)=>{kind=k;drop();const d=SHOTS[k];shot.src=`assets/sample-${d.file}-scan-4x3-800.webp`;shot.alt=d.alt;$('rType').textContent=d.type;$('rAge').textContent=d.age;$('rLook').textContent=d.look;$('fileMsg').textContent='Your photo stays on this device.';
  tabs.forEach(t=>{const on=t.dataset.kind===k;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;if(on&&focus)t.focus()});$('reading').setAttribute('aria-labelledby','tab-'+k);overlay()};
 tabs.forEach((t,i)=>{t.addEventListener('click',()=>pick(t.dataset.kind));t.addEventListener('keydown',e=>{const s={ArrowRight:1,ArrowLeft:-1}[e.key];if(s){e.preventDefault();pick(tabs[(i+s+3)%3].dataset.kind,true)}})});
 box.addEventListener('change',overlay);
 $('file').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;
  const u=URL.createObjectURL(file),probe=new Image();probe.src=u;
  try{await probe.decode()}catch{URL.revokeObjectURL(u);$('fileMsg').textContent='Couldn\'t open that one. Try a JPG or PNG.';return}
  drop();own=u;shot.src=u;shot.alt='Your photo';$('ownNote').hidden=false;$('fileMsg').textContent='That\'s your photo. It hasn\'t left this device.';overlay()});
 $('usePhoto').addEventListener('click',()=>{setUnit(kind,SHOTS[kind].issue);addNote(own?'I have a photo of it.':`Sample photo: ${SHOTS[kind].type.toLowerCase()}, about ${SHOTS[kind].age}.`);toForm()})}

/* ── voice desk ── */
{const SR=window.SpeechRecognition||window.webkitSpeechRecognition,mic=$('mic'),status=t=>{$('vStatus').textContent=t};
 const SAMPLE='Hi, it\'s an oil boiler with radiators and we\'ve got no heat since this morning. The red switch is on and there\'s oil in the tank.';
 let rec=null,run=0,got=null;
 if(SR)$('vTag').textContent='Working mic via Web Speech API · Simulated reply';
 else{mic.hidden=true;status('This browser can\'t take dictation, so here\'s a sample message instead.')}
 $('voiceBtn').addEventListener('click',()=>{const open=$('voice').hidden;$('voice').hidden=!open;$('voiceBtn').setAttribute('aria-expanded',open);if(!open)stop()});
 const button=on=>{mic.textContent=on?'Stop':'Start talking';mic.classList.toggle('mic-on',on)};
 const stop=()=>{run++;window.speechSynthesis?.cancel();if(rec){rec.onend=rec.onresult=rec.onerror=null;rec.abort();rec=null}button(false)};
 const fresh=who=>{stop();got=null;$('vUse').hidden=true;$('tape').hidden=true;$('tReplyRow').hidden=true;$('tReplyRow').classList.remove('alarm');$('tYou').textContent='';$('tWho').textContent=who;return run};
 const read=t=>{const k=Object.keys(UNITS).find(k=>UNITS[k].re.test(t));if(!k)return null;const i=UNITS[k].issues.findIndex(x=>x[1].test(t));return{k,i}};
 const reply=text=>{const danger=HAZARD.test(text),r=danger?null:read(text);let say;
  if(danger)say=DANGER;
  else if(!r)say='Got it, I wrote that down. Is it a boiler, a furnace, a water heater or an oil tank? You can pick it on the form.';
  else{const name=UNITS[r.k].name.toLowerCase();say=`Okay. ${r.i<0?`Something with the ${name}`:`${UNITS[r.k].name}, ${UNITS[r.k].issues[r.i][0].toLowerCase()}`}. ${r.k!=='tank'&&r.i===0&&!/switch/i.test(text)?'Check the red switch by the cellar stairs while you wait. ':''}Put your name and number on the form and that's all we need.`}
  got=danger?null:{text,...r};$('tReply').textContent=say;$('tReplyRow').hidden=false;$('tReplyRow').classList.toggle('alarm',danger);$('vUse').hidden=danger;
  status(danger?'This one\'s for 911, not us.':'Here\'s what the desk heard.');
  if($('aloud').checked&&window.speechSynthesis){const u=new SpeechSynthesisUtterance(say);u.lang='en-US';speechSynthesis.speak(u)}};
 const sample=async()=>{const id=fresh('Sample caller');$('tape').hidden=false;status('Playing a sample message.');
  if(calm())$('tYou').textContent=SAMPLE;else for(const w of SAMPLE.split(' ')){if(id!==run)return;$('tYou').textContent+=w+' ';await new Promise(r=>setTimeout(r,70))}
  if(id===run)reply(SAMPLE)};
 const listen=()=>{const id=fresh('You');let heard='',err='';rec=new SR();rec.lang='en-US';rec.interimResults=true;
  rec.onresult=e=>{heard=[...e.results].map(r=>r[0].transcript).join('').trim();$('tape').hidden=false;$('tYou').textContent=heard};
  rec.onerror=e=>{err=e.error};
  rec.onend=()=>{rec=null;button(false);if(id!==run)return;if(heard){reply(heard);return}
   status({'not-allowed':'The microphone is blocked for this page. You can play the sample message instead.','service-not-allowed':'Your browser won\'t allow dictation here. You can play the sample message instead.','audio-capture':'No microphone found. You can play the sample message instead.',network:'Your browser\'s speech service didn\'t answer. You can play the sample message instead.'}[err]||'Didn\'t catch anything. Try again, a little closer.')};
  button(true);status('Go ahead. What\'s wrong?');
  try{rec.start()}catch{rec=null;button(false);status('The microphone didn\'t start. You can play the sample message instead.')}};
 mic.addEventListener('click',()=>rec?rec.stop():listen());$('vSample').addEventListener('click',sample);
 $('vUse').addEventListener('click',()=>{const g=got;stop();if(g.k)setUnit(g.k,Math.max(0,g.i));else reopen();addNote(g.text);toForm()});
 addEventListener('pagehide',stop)}
})();
