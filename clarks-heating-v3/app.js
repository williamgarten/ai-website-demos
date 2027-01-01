/* Clark's Heating · page behaviour. Everything runs in this tab: nothing is sent, stored or booked. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const T=window.Thermal,PHONE='(860) 346-1137',TEL='tel:+18603461137';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const icon=id=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class','ic');s.setAttribute('aria-hidden','true');const u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href','#i-'+id);s.append(u);return s};
const go=id=>$(id).scrollIntoView({behavior:T.reduced.matches?'auto':'smooth',block:'start'});
const money=n=>'$'+Math.round(n).toLocaleString('en-US');

/* ── shared ticket: scanner, intake, voice, estimate and texts all read and write this ── */
const EQ={furnace:'Furnace',boiler:'Boiler',water:'Water heater',tank:'Oil tank'};
const S={symptom:null,equip:null,area:null,urgency:null,window:null,code:null};
const subs=[];const set=p=>{Object.assign(S,p);subs.forEach(f=>f(p))};

/* ── nav, reveals, ambient ── */
{
 let q=0;const win=$('window'),layers=$('layers');
 const onScroll=()=>{q=0;const y=scrollY,vh=innerHeight,max=document.documentElement.scrollHeight-vh;
  $('warmth').style.setProperty('--w',(max>0?y/max*100:0).toFixed(1)+'%');
  if(!T.reduced.matches&&y<vh)layers.style.transform=`translate3d(0,${(y*.16).toFixed(1)}px,0)`;
  const r=win.getBoundingClientRect();if(r.top<vh&&r.bottom>0)win.style.setProperty('--thaw',T.reduced.matches?'46%':(8+54*Math.min(1,Math.max(0,(vh-r.top)/(vh*.95)))).toFixed(1)+'%')};
 addEventListener('scroll',()=>{if(!q)q=requestAnimationFrame(onScroll)},{passive:true});requestAnimationFrame(onScroll);
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -7% 0px'});
 $$('.rv').forEach(n=>{const k=$$(':scope>.rv',n.parentNode).indexOf(n);if(k>0)n.style.setProperty('--d',(k%3)*.07+'s');io.observe(n)});
 const links=$$('.links a'),spy=new IntersectionObserver(es=>es.forEach(e=>{const a=links.find(l=>l.hash==='#'+e.target.id);if(a)e.isIntersecting?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')}),{rootMargin:'-45% 0px -50% 0px'});
 ['scanner','intake','estimate','reviews'].forEach(i=>spy.observe($(i)));
 $$('.svc').forEach(c=>c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();c.style.setProperty('--mx',e.clientX-r.left+'px');c.style.setProperty('--my',e.clientY-r.top+'px')}));
 T.frost($('frost'));
 const typing=e=>document.body.classList.toggle('typing',e.type==='focusin'&&e.target.matches('input[type=text]'));
 addEventListener('focusin',typing);addEventListener('focusout',typing);
}

/* ── Check This First ── */
{
 const box=$('firstCheck'),b=$$('input',box);
 box.addEventListener('change',()=>{const n=b.filter(x=>x.checked).length;
  $('fcMsg').textContent=n===3?'All three fine and still cold? Then it\'s worth a call.':`${n} of 3 checked`;$('fcCall').hidden=n<3});
}

/* ── Scanner ── */
const SCAN={
 furnace:{type:'Forced-Air Furnace (Gas)',age:'Est. 12–16 years',years:14,sev:'repair',symptom:'Uneven heat',alt:'Illustration of a forced-air furnace in a fieldstone basement',file:'sample-furnace-scan-4x3.webp',
  fault:'One burner is running cooler than the other three, and the return side looks starved for air.',fix:'Check the filter first. If it\'s clean, have the burners and flame sensor cleaned before replacing any parts.',
  spots:[[39,53.5,'Weak burner',1],[41,30,'171°F'],[57,71,'61°F']]},
 boiler:{type:'Cast-Iron Hydronic Boiler (Oil/Gas)',age:'Est. 14–18 years',years:16,sev:'repair',symptom:'Radiators staying cold',alt:'Illustration of a cast-iron boiler in a fieldstone basement',file:'sample-boiler-scan-4x3.webp',
  fault:'The supply pipe is hot and the return is cold, so heated water may not be moving through the house.',fix:'Test the circulator and bleed the air out of the loop. Both come before any talk of a new boiler.',
  spots:[[32,66,'178°F'],[26,22,'164°F',1],[84,23.4,'72°F',1]]},
 water:{type:'Tank Water Heater',age:'Est. 9–12 years',years:10,sev:'repair',symptom:'Running out of hot water',alt:'Illustration of a tank water heater in a fieldstone basement',file:'sample-water-heater-scan-4x3.webp',
  fault:'There\'s a cool band near the bottom of the tank, which often means sediment has built up.',fix:'Flush the tank, then recheck recovery time. Look for rust at the base before spending money on parts.',
  spots:[[57,36,'138°F'],[50,73,'Cool band',1]]}
};
{
 const view=$('view'),vis=$('vis'),heat=$('heat'),pres=$$('.preset');let kind='boiler',own=false,timer=0,seq=0;
 /* each sample photo loads once; if it fails the drawn illustration stands in */
 const photos={},photo=k=>photos[k]||=T.loadImage(T.url(SCAN[k].file)).catch(()=>null);
 let drawn=false;
 const prep=async k=>{const id=++seq,d=SCAN[k],im=await photo(k);if(id!==seq)return false;own=false;
  try{if(!im)throw 0;T.Studio.sample(vis,heat,k,im);drawn=false;vis.setAttribute('aria-label','Sample photo: '+d.type)}
  catch{T.Studio.art(vis,k);T.Studio.heat(heat,k);drawn=true;vis.setAttribute('aria-label',d.alt)}
  vis.classList.toggle('graded',!drawn);return true};
 /* the hero preview card only exists from 768px up, including after a phone is turned sideways */
 const wide=matchMedia('(min-width:768px)'),preview=async()=>{if(!wide.matches)return;const im=await photo('boiler'),pv=$('pvHeat');try{if(!im)throw 0;T.Studio.sampleHeat(pv,'boiler',im)}catch{T.Studio.heat(pv,'boiler')}};
 T.settled.then(preview);wide.addEventListener('change',preview);
 const reset=()=>{clearTimeout(timer);view.classList.remove('scanning','done','show-vis');$('spots').replaceChildren();$('lensbtns').hidden=true;$('rBody').hidden=true;$('rWait').hidden=false};
 const scan=()=>{reset();$('rWait').textContent='Scanning…';void view.offsetWidth;view.classList.add('scanning');timer=setTimeout(show,T.reduced.matches?60:1220)};
 const show=()=>{const d=SCAN[kind];view.classList.remove('scanning');view.classList.add('done');$('lensbtns').hidden=false;mode('heat');
  $('rType').textContent=d.type;$('rAge').textContent=d.age+' · Sample';$('rFault').textContent=d.fault;$('rFix').textContent=d.fix;$('rNote').hidden=!own;$('rWait').hidden=true;$('rBody').hidden=false;
  if(!own&&!drawn)d.spots.forEach(([x,y,t,l],i)=>{const s=el('span',l?'l':'');s.style.cssText=`left:${x}%;top:${y}%;animation-delay:${i*.12}s`;s.append(el('b','',t));$('spots').append(s)})};
 const mode=v=>{view.classList.toggle('show-vis',v==='vis');$$('button',$('lensbtns')).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))};
 $('lensbtns').addEventListener('click',e=>{const b=e.target.closest('button');if(b)mode(b.dataset.v)});
 const mark=k=>pres.forEach(p=>p.setAttribute('aria-pressed',p.dataset.kind===k));
 pres.forEach(p=>p.addEventListener('click',async()=>{kind=p.dataset.kind;mark(kind);reset();if(await prep(kind)){scan();if(innerWidth<=900){const r=$('scope').getBoundingClientRect();if(r.top+r.width*.75>innerHeight)$('scope').scrollIntoView({behavior:T.reduced.matches?'auto':'smooth',block:'start'})}}}));
 $('runScan').addEventListener('click',scan);
 T.whenNear($('scanner'),()=>{if(seq===0)prep('boiler')},'700px');

 const say=(m,bad)=>{$('dropMsg').textContent=m;$('drop').classList.toggle('bad',!!bad)};
 const take=async f=>{if(!f)return;
  if(!f.type.startsWith('image/')){say('That file isn\'t a photo. Try a JPG or PNG.',true);return}
  const u=URL.createObjectURL(f),id=++seq;
  try{const im=await T.loadImage(u);if(id!==seq)return;reset();kind='boiler';own=true;mark(null);vis.classList.remove('graded');T.Studio.photo(vis,heat,im);vis.setAttribute('aria-label','Your photo');say('Photo loaded. It stays on this device.');scan()}
  catch{say('This browser can\'t open that photo format. Try a JPG or PNG.',true)}finally{URL.revokeObjectURL(u)}};
 $('file').addEventListener('change',e=>{take(e.target.files[0]);e.target.value=''});
 const drop=$('drop');['dragenter','dragover'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add('over')}));['dragleave','drop'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove('over')}));
 drop.addEventListener('drop',e=>take(e.dataTransfer.files[0]));
 ['dragover','drop'].forEach(t=>addEventListener(t,e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files'))e.preventDefault()}));
 $('rSend').addEventListener('click',()=>{const d=SCAN[kind];calc.load({sys:kind,age:d.years,sev:d.sev,from:`Filled in from your scan: ${d.type}, ${d.age.toLowerCase()}.`});
  chat.handoff({equip:kind,symptom:d.symptom},`The scan is on your ticket: ${d.type}. I filled in the estimate below too.`);go('intake')});
}

/* ── language: pull ticket details out of a plain sentence ── */
const HAZARD=/\b(smell\w*|odou?r)\b.{0,20}\b(gas|propane|rotten)|\bgas\b.{0,12}\b(smell|leak|odou?r)|carbon monoxide|\bco\b.{0,8}(alarm|detector)|on fire|smoke\b/i;
const first=(t,rules)=>{for(const[r,v]of rules)if(r.test(t))return v;return null};
function parse(t){const o={};const put=(k,v)=>{if(v)o[k]=v};
 put('equip',first(t,[[/water heater|hot water (tank|heater)/i,'water'],[/boiler|radiator|baseboard|hydronic/i,'boiler'],[/furnace|forced.?air|\bducts?\b|\bvents?\b/i,'furnace'],[/oil tank|fuel tank|\btank\b/i,'tank'],[/no hot water/i,'water']]));
 put('symptom',first(t,[[/no hot water|out of hot water/i,'No hot water'],[/leak|drip|puddle|water on the floor/i,'Leaking'],[/nois|bang|rattl|squeal|grind|clank|loud/i,'Strange noise'],[/clean|tune.?up|mainten|annual|check.?up/i,'Cleaning or tune-up'],[/no heat|not heating|no warm|won.?t (start|turn|fire|kick|come)|stopped|quit|died|broke|freezing|\bcold\b/i,'No heat']]));
 const town=t.match(/\b(cromwell|portland|durham|haddam|east hampton|middlefield|berlin|meriden|rocky hill)\b/i);
 put('area',first(t,[[/westfield/i,'Westfield'],[/south farms/i,'South Farms'],[/alsop|washington st/i,'Alsop & Washington'],[/downtown|main st/i,'Downtown']])||(town?town[0].replace(/\b\w/g,c=>c.toUpperCase()):/\bmiddletown\b/i.test(t)?'Middletown':/nearby|outside/i.test(t)?'Nearby town':null));
 put('urgency',first(t,[[/no rush|planning|whenever|next (month|year|season)|not urgent/i,'Just planning'],[/right away|right now|\bnow\b|today|tonight|asap|emergency|urgent|freezing/i,'Right away'],[/this week|tomorrow|soon|few days/i,'This week']]));
 put('window',first(t,[[/after.?hours|evening|tonight|night/i,'After hours'],[/morning|\bam\b/i,'Morning'],[/afternoon|\bpm\b/i,'Afternoon'],[/any ?time|flexible/i,'Any time']]));
 return o}

/* ── Intake chat ── */
const STEPS=[
 {k:'symptom',label:'Problem',ask:'What\'s going on?',opts:['No heat','No hot water','Leaking','Strange noise','Cleaning or tune-up']},
 {k:'equip',label:'Equipment',ask:'Which equipment is it?',opts:['Furnace','Boiler','Water heater','Oil tank']},
 {k:'area',label:'Area',ask:'Where\'s the house?',opts:['Downtown','Westfield','South Farms','Alsop & Washington','Nearby town']},
 {k:'urgency',label:'How soon',ask:'How soon do you need someone?',opts:['Right away','This week','Just planning']},
 {k:'window',label:'Time',ask:'What time of day works best?',opts:['Morning','Afternoon','After hours','Any time']}];
const show=(k,v)=>k==='equip'?EQ[v]:v;
const chat=(()=>{
 const log=$('log'),chips=$('chips'),pane=$('pane');let want='symptom',turn=0;
 const end=()=>{pane.scrollTop=pane.scrollHeight};
 const add=(who,text)=>{const m=el('div','msg '+who,text);log.append(m);end();return m};
 const later=(fn)=>{const id=++turn,d=el('div','msg bot dots');d.append(el('i'),el('i'),el('i'));$$('.dots',log).forEach(n=>n.remove());log.append(d);end();chips.replaceChildren();setTimeout(()=>{d.remove();if(id===turn)fn()},T.reduced.matches?80:520)};
 const setChips=(list,hot)=>{chips.replaceChildren(...list.map(t=>{const b=el('button',t===hot?'hot':'',t);b.type='button';b.addEventListener('click',()=>user(t));return b}));end()};
 const slots=()=>{$('slots').replaceChildren(...STEPS.map(s=>{const b=el('button',S[s.k]?'on':'');b.type='button';b.append(el('small','',s.label),el('b','',S[s.k]?show(s.k,S[s.k]):'Not set'));b.append(el('span','vh',S[s.k]?'. Change':'. Answer now'));
  b.addEventListener('click',()=>{set({[s.k]:null,code:null});want=s.k;later(()=>{add('bot',s.ask);setChips(s.opts)})});return b}))};
 const next=lead=>{const s=STEPS.find(s=>!S[s.k]);want=s?s.k:'confirm';
  if(s){add('bot',(lead?lead+' ':'')+s.ask);setChips(s.opts)}
  else{add('bot',`${lead?lead+' ':''}That's everything: ${S.symptom.toLowerCase()}, ${EQ[S.equip].toLowerCase()}, ${S.area}, ${S.urgency.toLowerCase()}, ${S.window.toLowerCase()}. Lock in the demo booking?`);setChips(['Lock in demo booking','Start over'],'Lock in demo booking')}};
 const book=()=>{const code='CH-'+(1000+Math.floor(Math.random()*9000));want='done';set({code});
  const t=el('div','tix'),h=el('header');h.append(el('b','','Demo booking ticket'),el('span','',code));const dl=el('dl');
  STEPS.forEach(s=>{const d=el('div');d.append(el('dt','',s.k==='window'?'Requested time':s.label),el('dd','',show(s.k,S[s.k])));dl.append(d)});
  const a=el('a','tk-call',`Call ${PHONE}`);a.href=TEL;t.append(h,dl,el('p','','Simulated booking. Nothing was sent to Clark\'s Heating. To get on the real schedule, call.'),a);log.append(t);setChips(['See the estimate','See the follow-up texts','Start over'])};
 const restart=()=>{set({symptom:null,equip:null,area:null,urgency:null,window:null,code:null});later(()=>next('Fresh ticket.'))};
 function user(text){text=text.trim();if(!text)return;
  if(text==='See the estimate'||text==='See the follow-up texts'){go(text==='See the estimate'?'calc':'stages');return}
  add('me',text);
  if(HAZARD.test(text)){later(()=>{const m=add('bot warn','');m.append('Stop here. Leave the house now, don\'t touch any switches, and call ');const a=el('a','','911');a.href='tel:911';m.append(a,' from outside. Sort out the heat after the house is safe.');setChips(['Everyone is safe, keep going'])});return}
  if(/^start over/i.test(text)){restart();return}
  if(want==='confirm'&&/lock|\byes\b|yep|sure|\bok|book|confirm|go ahead/i.test(text)){later(()=>{add('bot','Locked in.');book()});return}
  const got=parse(text);
  if(want==='done'){if(!Object.keys(got).length){later(()=>{add('bot',`Ticket ${S.code} is set. Start over for a new one, or call ${PHONE} to talk to a person.`);setChips(['See the estimate','See the follow-up texts','Start over'])});return}got.code=null}
  const had=Object.keys(got).length;
  /* an unmatched answer still counts for the open questions where any words will do */
  if(!got[want]&&!/keep going/i.test(text)&&(want==='symptom'||want==='area')&&(!had||want==='area'&&!got.symptom)&&text.length>2&&text.length<60)got[want]=text[0].toUpperCase()+text.slice(1);
  const any=Object.keys(got).length;set(got);
  const tip=got.symptom==='Leaking'&&(got.equip||S.equip)==='water'?'If you can reach it safely, shut the cold water valve above the tank.':got.symptom==='No heat'?'Sorry, that\'s no fun in this weather. It\'s worth checking the red emergency switch while we talk.':any?'Got it.':/keep going/i.test(text)?'Good. Back to the ticket.':'I didn\'t catch that one. You can tap an answer too.';
  later(()=>next(tip))}
 $('sayForm').addEventListener('submit',e=>{e.preventDefault();const v=$('say').value;$('say').value='';user(v)});
 subs.push(slots);slots();
 add('bot','Hi, you\'ve reached the Clark\'s Heating demo desk. What\'s going on? Tap one or type it out.');setChips(STEPS[0].opts);
 $$('.svc').forEach(a=>a.addEventListener('click',()=>{const k=a.dataset.equip;set({equip:k,code:null});calc.load({sys:k});later(()=>next(`${EQ[k]} noted.`))}));
 return{handoff(p,lead){set({...p,code:null});later(()=>next(lead))}}
})();

/* ── Voice desk ── */
{
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition,ptt=$('ptt'),vlog=$('vLog'),status=m=>{$('vStatus').textContent=m};
 const CALLS=[
  {t:{symptom:'No heat',equip:'boiler',urgency:'Right away'},l:[['You','Hi, we\'ve got no heat. It\'s a 1920s colonial with radiators and it\'s getting cold in here.'],['Desk','Sorry to hear it. Radiators usually mean a boiler. Is the red emergency switch on, and is there oil in the tank?'],['You','Switch is on. The tank\'s about half full.'],['Desk','Good, that rules out the two easy ones. I have no heat, a boiler, and you need someone right away. Want to pick a time?']]},
  {t:{symptom:'Leaking',equip:'water',urgency:'Right away'},l:[['You','My water heater\'s leaking. There\'s a puddle on the basement floor.'],['Desk','Okay. If you can reach it safely, shut the cold water valve above the tank. Is the water coming from the top or the bottom?'],['You','Looks like the bottom.'],['Desk','Thanks, that helps. Bottom leaks can mean the tank itself, so it needs to be seen. I\'ve marked it right away. Want to pick a time?']]},
  {t:{symptom:'Cleaning or tune-up',equip:'furnace',urgency:'Just planning'},l:[['You','I\'d like to get my furnace cleaned. Nothing\'s wrong with it.'],['Desk','Easy one. Has the filter been changed lately, and is it making any new noises?'],['You','New filter last month. No noises.'],['Desk','Great, so a standard cleaning. I have a furnace, no rush. Want to pick a time of day?']]}];
 let run=0,mode='idle',rec=null,found=null,level=0,mic=null;
 const M=m=>{mode=m;ptt.setAttribute('aria-pressed',m==='listen');$('pttIcon').setAttribute('href',m==='listen'||m==='call'?'#i-stop':'#i-mic');$('pttLabel').textContent=m==='listen'?'Stop listening':m==='call'?'End sample call':SR?'Push to talk':'Play a sample call'};
 const line=(who,text,cls='')=>{$('vLog').querySelector('.v-empty')?.remove();const p=el('p',(who==='Desk'?'desk-l ':'')+cls);const s=el('span','',text);p.append(el('b','',who==='Desk'?'AI desk':who),s);vlog.append(p);vlog.scrollTop=vlog.scrollHeight;return s};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const speak=text=>new Promise(r=>{if(!$('speak').checked||!window.speechSynthesis){r(false);return}const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=1.04;let k;const fin=ok=>{clearTimeout(k);r(ok)};u.onend=()=>fin(true);u.onerror=()=>fin(false);k=setTimeout(()=>fin(false),text.length*95+2500);speechSynthesis.cancel();speechSynthesis.speak(u)});
 const hush=()=>{run++;window.speechSynthesis?.cancel();if(rec){rec.onend=rec.onresult=rec.onerror=null;try{rec.abort()}catch{}rec=null}closeMic();M('idle')};
 const closeMic=()=>{if(mic){mic.stream.getTracks().forEach(t=>t.stop());mic.ctx.close().catch(()=>{});mic=null}};
 const finish=t=>{found=t;$('vSend').hidden=!Object.keys(t).length;M('idle');status(SR?'Tap to talk, or hold while you speak.':'Play another sample, or type in the chat.')};
 async function play(i){hush();const id=run,c=CALLS[i];vlog.replaceChildren();$('vSend').hidden=true;M('call');
  for(const[who,text]of c.l){if(id!==run)return;M('call');status(who==='Desk'?'AI desk is answering':'Sample caller is talking');const s=line(who,''),words=text.split(' ');
   if(who==='Desk'){mode='reply';s.textContent=text;vlog.scrollTop=vlog.scrollHeight;const ok=await speak(text);if(id!==run)return;await wait(ok?250:1300)}
   else for(const w of words){if(id!==run)return;s.textContent+=(s.textContent?' ':'')+w;vlog.scrollTop=vlog.scrollHeight;await wait(T.reduced.matches?12:95)}
   if(id!==run)return;await wait(260)}
  if(id===run)finish(c.t)}
 async function answer(text){const id=++run;mode='think';status('AI desk is thinking');await wait(600);if(id!==run)return;const p=parse(text);let r;
  if(HAZARD.test(text)){r='Please leave the house now and call 911 from outside. Don\'t touch any switches on the way out.';for(const k in p)delete p[k]}
  else{const bits=[p.symptom&&p.symptom.toLowerCase(),p.equip&&(p.equip==='tank'?'an ':'a ')+EQ[p.equip].toLowerCase(),p.area].filter(Boolean).join(', ');
   r=bits?`Got it. I have ${bits}.`:'Thanks. I can help with boilers, furnaces, water heaters and oil tanks.';
   if(p.symptom==='No heat')r+=' While we talk, check that the red emergency switch is on.';if(p.symptom==='Leaking')r+=' If you can reach it safely, shut off the water feeding it.';
   r+=!p.equip?' Which equipment is it?':!p.urgency?' How soon do you need someone?':!p.window?' What time of day works best?':' Ready to put it on a ticket?'}
  M('call');mode='reply';status('AI desk is answering');line('Desk',r);await speak(r);if(id===run)finish(p)}
 function listen(){hush();const id=run;let final='',out=null;vlog.replaceChildren();$('vSend').hidden=true;rec=new SR();rec.lang='en-US';rec.interimResults=true;rec.continuous=false;M('listen');status('Listening. Tell me what\'s wrong.');
  rec.onaudiostart=()=>openMic(id);
  rec.onresult=e=>{let t='';for(const r of e.results)t+=r[0].transcript;final=t.trim();if(!out)out=line('You','','interim');out.textContent=final;vlog.scrollTop=vlog.scrollHeight};
  let err='';rec.onerror=e=>{err=e.error};
  rec.onend=()=>{rec=null;closeMic();if(id!==run)return;M('idle');
   if(final){out.parentNode.classList.remove('interim');answer(final);return}
   status(err==='not-allowed'||err==='service-not-allowed'?'The microphone is blocked for this page. Try a sample call below.':err==='audio-capture'?'No microphone found. Try a sample call below.':err==='network'?'The browser\'s speech service didn\'t respond. Try a sample call below.':'I didn\'t hear anything. Tap to try again.')};
  try{rec.start()}catch{rec=null;M('idle');status('The microphone didn\'t start. Tap to try again.')}}
 /* real input level for the waveform. Desktop only: phones let one thing at a time use the mic */
 async function openMic(id){if(!matchMedia('(hover:hover) and (pointer:fine)').matches||!navigator.mediaDevices||!window.AudioContext)return;
  try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});if(id!==run||mode!=='listen'){stream.getTracks().forEach(t=>t.stop());return}
   const ctx=new AudioContext(),an=ctx.createAnalyser();an.fftSize=512;ctx.createMediaStreamSource(stream).connect(an);mic={stream,ctx,an,buf:new Uint8Array(512)}}catch{}}
 /* tap toggles, hold-to-talk releases */
 let down=0,held=false;
 if(SR){ptt.addEventListener('pointerdown',()=>{held=false;if(mode!=='idle')return;down=performance.now();listen();held=true});
  const up=()=>{if(held&&down&&performance.now()-down>450&&rec)rec.stop();down=0};ptt.addEventListener('pointerup',up);ptt.addEventListener('pointercancel',up)}
 ptt.addEventListener('click',()=>{if(held){held=false;return}
  if(mode==='idle')SR?listen():play(0);else if(mode==='listen')rec?.stop();else{hush();status('Call ended.')}});
 $('vBadge').textContent=SR?'Working mic (Web Speech API) · Simulated AI reply':'Simulated demo';$('vBadge').classList.toggle('ok',!!SR);
 if(!SR){$('vFine').textContent='This browser doesn\'t offer speech recognition, so the desk plays sample calls instead.';status('Tap to play a sample call.')}M('idle');
 $$('[data-call]').forEach(b=>b.addEventListener('click',()=>play(+b.dataset.call)));
 $('speak').addEventListener('change',()=>{if(!$('speak').checked)window.speechSynthesis?.cancel()});
 $('vSend').addEventListener('click',()=>{hush();chat.handoff(found,'I carried over your voice call.');if(found.equip)calc.load({sys:found.equip,sev:found.symptom==='Cleaning or tune-up'?'tune':'repair'});go('intake')});
 addEventListener('pagehide',hush);
 /* waveform */
 const cv=$('wave'),bars=new Float32Array(64);
 const draw=now=>{const[c,w,h]=T.fit(cv,2),t=now/1000,n=Math.min(64,w/9|0),gap=w/n;let live=.06;
  if(mode==='listen'){if(mic){mic.an.getByteTimeDomainData(mic.buf);let s=0;for(const v of mic.buf)s+=(v-128)**2;live=Math.min(1,.07+Math.sqrt(s/mic.buf.length)/26)}else live=.5}else if(mode==='reply')live=.72;else if(mode==='call')live=.5;else if(mode==='think')live=.16;
  level+=(live-level)*.16;c.clearRect(0,0,w,h);const G=c.createLinearGradient(0,0,w,0);mode==='listen'?(G.addColorStop(0,'#38BDF8'),G.addColorStop(.5,'#FFB020'),G.addColorStop(1,'#38BDF8')):(G.addColorStop(0,'#62468f'),G.addColorStop(.5,'#FF5A1F'),G.addColorStop(1,'#62468f'));c.fillStyle=G;
  for(let i=0;i<n;i++){const u=(i+.5)/n*2-1,env=.35+.65*Math.cos(u*1.3),v=Math.abs(Math.sin(t*5.1+i*.63)*.55+Math.sin(t*8.3-i*.41)*.45);bars[i]+=(v*env*level-bars[i])*.35;const H=3+bars[i]*h*.78;c.beginPath();c.roundRect(i*gap+gap*.28,(h-H)/2,gap*.42,H,3);c.fill()}};
 T.whenNear(cv,()=>draw(900),'0px');T.whileVisible(cv,draw);
}

/* ── Estimate ── */
const calc=(()=>{
 /* invented sample numbers for the demo: parts low/high and labor hours low/high */
 const P={furnace:{tune:[15,45,1,1.5],repair:[60,290,1,2.5],major:[380,980,3,5]},boiler:{tune:[25,65,1.5,2],repair:[85,360,1.5,3],major:[450,1250,3.5,6]},water:{tune:[10,35,.75,1.25],repair:[45,240,1,2],major:[780,1500,3,4.5]},tank:{tune:[10,40,.5,1],repair:[60,260,1,2.5],major:[650,1700,4,7]}};
 const DIAG=119,RATE=125,AFTER=95,f=$('calc'),r5=n=>Math.round(n/5)*5,span=(a,b)=>`${money(a)} – ${money(b)}`;
 let cur=[0,0],raf=0;
 const roll=(lo,hi)=>{cancelAnimationFrame(raf);const a=cur.slice(),t0=performance.now();const step=n=>{const k=T.reduced.matches?1:Math.min(1,(n-t0)/420),e=1-(1-k)**3;cur=[a[0]+(lo-a[0])*e,a[1]+(hi-a[1])*e];$('pLo').textContent=money(cur[0]);$('pHi').textContent=money(cur[1]);if(k<1)raf=requestAnimationFrame(step)};step(t0)};
 const val=n=>f.elements[n].value;
 const update=()=>{const sys=val('sys'),sev=val('sev'),age=+$('age').value,aft=$('after').checked,[a,b,c,d]=P[sys][sev],wear=1+Math.max(0,age-10)*.012;
  $('ageOut').textContent=age+(age===1?' year':' years');$('age').style.setProperty('--p',(age-1)/34*100+'%');
  const parts=[r5(a*wear),r5(b*wear)],lab=[r5(c*RATE),r5(d*RATE)],x=aft?AFTER:0;
  $('lDiag').textContent=money(DIAG);$('lParts').textContent=span(...parts);$('lLabor').textContent=span(...lab);$('lAfterRow').hidden=!aft;$('lAfter').textContent=money(AFTER);
  roll(DIAG+parts[0]+lab[0]+x,DIAG+parts[1]+lab[1]+x);
  $('advice').textContent=sev==='tune'?'A cleaning shouldn\'t turn into a sales pitch. Ask to see anything that\'s flagged.':sev==='major'&&age>=(sys==='water'?10:18)?'At this age, ask for the repair price and the replacement price side by side before you decide.':sev==='major'?'A big part on younger equipment is often still worth fixing. Ask about the manufacturer\'s warranty.':age>=20?'A repair can still make sense on older equipment. Ask how long the fix is likely to last.':'Most of the spread is parts. The price firms up once the fault is confirmed.'};
 f.addEventListener('input',e=>{if(e.target.name==='sys')$('calcFrom').hidden=true;update()});
 const load=o=>{const same=!o.sys||o.sys===val('sys');if(o.sys)f.elements.sys.value=o.sys;if(o.sev)f.elements.sev.value=o.sev;if(o.age)$('age').value=o.age;if('after'in o)$('after').checked=o.after;if(o.from){$('calcFrom').textContent=o.from;$('calcFrom').hidden=false}else if(!same)$('calcFrom').hidden=true;update()};
 subs.push(p=>{const o={};if(p.equip)o.sys=p.equip;if(p.symptom)o.sev=p.symptom==='Cleaning or tune-up'?'tune':'repair';if(p.window)o.after=p.window==='After hours';if(Object.keys(o).length)load(o)});
 $('calcBook').addEventListener('click',()=>{const sev=val('sev'),p={equip:val('sys')};if(sev==='tune')p.symptom='Cleaning or tune-up';else if(S.symptom==='Cleaning or tune-up')p.symptom=null;if($('after').checked)p.window='After hours';const keep={sev,age:$('age').value,after:$('after').checked};chat.handoff(p,`I have your ${EQ[p.equip].toLowerCase()} and the sample range of ${$('lParts').textContent?money(r5(cur[0]))+' to '+money(r5(cur[1])):''}.`);load(keep);go('intake')});
 update();return{load};
})();

/* ── Follow-up texts ── */
{
 const tabs=$$('#stages button'),th=$('thread');let at=0;
 const texts=()=>{const e=S.equip?EQ[S.equip].toLowerCase():'boiler',s=(S.symptom||'No heat').toLowerCase(),w=(S.window||'Morning').toLowerCase(),c=S.code||'CH-4821';return[
  ['Right after booking',['in',`Clark's Heating: you're on the list. ${e[0].toUpperCase()+e.slice(1)}, ${s}. Requested time: ${w}. Ticket ${c}.`],['in',`Need to add something? Reply here or call ${PHONE.replace(/ /g,'\u00a0').replace('-','\u2011')}.`],['out','Basement door is on the left side of the house.']],
  ['Day of the visit',['in',`Clark's Heating: we're on the way for your ${e}. ETA about 25 minutes.`],['in','If you can, clear a few feet around the equipment.'],['out','Will do, thanks.']],
  ['The day after',['in',`Clark's Heating: is the ${e} still running right?`],['in','And was everything explained plainly? If anything felt like a sales pitch, we want to hear it.'],['out','All good. Appreciated you showing me the old part.']],
  ['Next September',['in',`Clark's Heating: cold weather's coming. Want to get the ${e} ${S.equip==='water'?'flushed':'checked'} before you need it?`],['in','Reply YES and we\'ll suggest a few times.'],['out','YES']]][at]};
 const draw=()=>{const[t,...m]=texts();th.replaceChildren(el('time','',t),...m.map(([d,x],i)=>{const n=el('p','sms '+d,x);n.style.animationDelay=i*.28+'s';return n}));th.scrollTop=0};
 const pick=(i,focus)=>{at=i;tabs.forEach((b,k)=>{b.setAttribute('aria-selected',k===i);b.tabIndex=k===i?0:-1});th.setAttribute('aria-labelledby','st'+i);if(focus)tabs[i].focus();draw()};
 tabs.forEach((b,i)=>{b.addEventListener('click',()=>pick(i));b.addEventListener('keydown',e=>{const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();pick((i+d+4)%4,true)}})});
 subs.push(draw);draw();
}

/* ── Owner View ── */
{
 const d=$('owner'),sl=['s1','s2','s3','s4'].map($);
 const upd=()=>{const[a,b,c,m]=sl.map(s=>+s.value),calls=a*4.33*c/100,mon=calls*b;
  sl.forEach(s=>s.style.setProperty('--p',(s.value-s.min)/(s.max-s.min)*100+'%'));
  $('s1o').textContent=a;$('s2o').textContent=money(b);$('s3o').textContent=c+'%';$('s4o').textContent=m;
  $('oCalls').textContent=calls.toFixed(1);$('oMonth').textContent=money(mon);$('oSeason').textContent=money(mon*m);
  $('oAfter').textContent=(calls*.4).toFixed(1)+' of '+(a*4.33).toFixed(1)+' missed';$('oPhoto').textContent=(calls*.3).toFixed(1)+' of '+(a*4.33).toFixed(1)+' missed';$('mAfter').style.transform=`scaleX(${a?.4*c/100:0})`;$('mPhoto').style.transform=`scaleX(${a?.3*c/100:0})`};
 sl.forEach(s=>s.addEventListener('input',upd));
 const open=()=>{d.classList.remove('bye');document.documentElement.style.overflow='hidden';d.showModal();d.scrollTop=0;upd()};
 const close=()=>{if(!d.open||d.classList.contains('bye'))return;if(T.reduced.matches){d.close();return}d.classList.add('bye');setTimeout(()=>d.close(),250)};
 d.addEventListener('close',()=>{d.classList.remove('bye');document.documentElement.style.overflow=''});
 d.addEventListener('cancel',e=>{e.preventDefault();close()});
 d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left)close()});
 $('ownClose').addEventListener('click',close);$$('[data-owner]').forEach(b=>b.addEventListener('click',open));upd();
}
})();
