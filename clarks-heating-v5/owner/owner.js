/* Missed-call calculator and sample follow-up texts. Runs in this tab only. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),usd=n=>'$'+Math.round(n).toLocaleString('en-US');
const inputs=['calls','ticket','rate','months'].map($);
const update=()=>{const[calls,ticket,rate,months]=inputs.map(i=>+i.value);
 const missed=calls*4.33,won=missed*rate/100,month=won*ticket;
 inputs.forEach(s=>s.style.setProperty('--p',(s.value-s.min)/(s.max-s.min)*100+'%'));
 $('o-calls').textContent=calls;$('o-ticket').textContent=usd(ticket);$('o-rate').textContent=rate+'%';$('o-months').textContent=months;
 $('r-missed').textContent=missed.toFixed(1);$('r-won').textContent=won.toFixed(1);$('r-month').textContent=usd(month);$('r-season').textContent=usd(month*months)};
$('sliders').addEventListener('input',update);update();

/* the thread grows one text at a time, the way it would on a customer's phone */
const tabs=[...$('stages').children],thread=$('thread'),steps=[...thread.children];
const pick=(i,focus)=>{tabs.forEach((b,k)=>{b.setAttribute('aria-selected',k===i);b.tabIndex=k===i?0:-1});steps.forEach((s,k)=>s.hidden=k>i);
 thread.setAttribute('aria-labelledby','st'+i);if(focus)tabs[i].focus();thread.scrollTop=thread.scrollHeight};
tabs.forEach((b,i)=>{b.addEventListener('click',()=>pick(i));b.addEventListener('keydown',e=>{const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();pick((i+d+4)%4,true)}})});
pick(0);
})();
