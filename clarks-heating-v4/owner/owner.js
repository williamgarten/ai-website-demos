/* Missed-call calculator. Sample model, runs in this tab only. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),usd=n=>'$'+Math.round(n).toLocaleString('en-US');
const update=()=>{const[calls,ticket,rate,months]=['calls','ticket','rate','months'].map(i=>+$(i).value);
 const missed=calls*4.33,won=missed*rate/100,month=won*ticket;
 $('o-calls').textContent=calls;$('o-ticket').textContent=usd(ticket);$('o-rate').textContent=rate+'%';$('o-months').textContent=months;
 $('r-missed').textContent=missed.toFixed(1);$('r-won').textContent=won.toFixed(1);$('r-month').textContent=usd(month);$('r-season').textContent=usd(month*months)};
$('sliders').addEventListener('input',update);update();
})();
