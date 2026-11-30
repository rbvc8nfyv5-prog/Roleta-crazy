
javascript:(()=>{
const ID="VITORIA_ALT14";
if(document.getElementById(ID)){
document.getElementById(ID).remove();
return;
}

const W=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

const RED=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];

const KEY="VITORIA_ALT14_HISTORY";

let H=[];

try{
H=JSON.parse(localStorage.getItem(KEY)||"[]");
H=H.filter(n=>Number.isInteger(n)&&n>=0&&n<=36);
}catch(e){H=[];}

function save(){
try{
localStorage.setItem(KEY,JSON.stringify(H));
}catch(e){}
}

function neighbors(n){
const i=W.indexOf(n);
return [W[(i+36)%37],n,W[(i+1)%37]];
}

function terminals(n){
return [...new Set(neighbors(n).map(x=>x%10))];
}

function coverage(t){
const S=new Set();
W.filter(n=>n%10===t).forEach(n=>{
neighbors(n).forEach(x=>S.add(x));
});
return [...S].sort((a,b)=>a-b);
}

function has(n,t){
return terminals(n).includes(t);
}

function findSignals(block){

const end=block.length-1;
let signals=[];

for(let step=1;step<=3;step++){

let i=end-2*step;
let j=end-step;
let k=end;
let close=end+step;

if(i<0||close>=14)continue;

let n1=block[i];
let n2=block[j];
let n3=block[k];

let A=terminals(n1).filter(t=>has(n3,t));
let B=terminals(n2);

for(let a of A){
for(let b of B){

if(a===b)continue;

let direct=
Number(n1%10===a)+
Number(n2%10===b)+
Number(n3%10===a);

let exclusive=
Number(!has(n1,b))+
Number(!has(n2,a))+
Number(!has(n3,b));

let repeated=
Number(n1===n2)+
Number(n2===n3);

let score=
direct*20+
exclusive*8+
(step===1?6:step===2?4:2)-
repeated*15;

signals.push({
a,b,step,
positions:[i,j,k,close],
numbers:[n1,n2,n3],
close,
score,
direct,
exclusive
});

}
}
}

signals.sort((a,b)=>
b.score-a.score||
a.step-b.step||
a.b-b.b||
a.a-b.a
);

return signals;
}

function selectSignal(block){

let all=findSignals(block);

if(!all.length)return null;

let best=all[0];

if(best.direct<1)return null;

let conflicting=all.find(x=>
x.b!==best.b&&x.score===best.score
);

if(conflicting)return null;

return best;
}

function simulate(block){

let active=null;
let attempts=[];
let green=false;
let lastResult=null;

for(let i=0;i<block.length;i++){

let n=block[i];

if(active&&i===active.close){

let hit=has(n,active.b);
let dry=n%10===active.b;

lastResult={
...active,
result:n,
status:hit?"GREEN":"LOSS",
dry
};

attempts.push(lastResult);

active=null;

if(hit){
green=true;
break;
}

}

if(!green&&!active){

let prefix=block.slice(0,i+1);

let candidate=selectSignal(prefix);

if(candidate){
active=candidate;
}

}

}

return {
active,
attempts,
green,
lastResult,
complete:block.length===14
};

}

let panel=document.createElement("div");

panel.id=ID;

panel.style.cssText=`
position:fixed;
inset:0;
z-index:2147483647;
background:#080d17;
color:white;
font-family:Arial,sans-serif;
overflow:auto;
padding:10px;
box-sizing:border-box;
`;

panel.innerHTML=`
<style>

#${ID} *{
box-sizing:border-box;
}

#${ID} button{
border:1px solid #40516a;
border-radius:8px;
background:#26354b;
color:white;
font-weight:bold;
padding:10px;
cursor:pointer;
touch-action:manipulation;
}

#${ID} .card{
background:#121c2c;
border:1px solid #293a52;
border-radius:12px;
padding:12px;
margin:8px 0;
}

#${ID} .keypad{
display:grid;
grid-template-columns:repeat(7,minmax(0,1fr));
gap:5px;
}

#${ID} .num{
height:46px;
font-size:20px;
padding:0;
}

#${ID} .timeline{
display:grid;
grid-template-columns:repeat(14,minmax(0,1fr));
gap:3px;
margin:10px 0;
}

#${ID} .cell{
min-height:43px;
border-radius:5px;
display:flex;
flex-direction:column;
align-items:center;
justify-content:center;
font-size:13px;
font-weight:bold;
background:#26354b;
}

#${ID} .small{
font-size:10px;
color:#cbd5e1;
}

#${ID} .muted{
color:#94a3b8;
font-size:12px;
}

#${ID} .green{
color:#4ade80;
}

#${ID} .red{
color:#fb7185;
}

#${ID} .yellow{
color:#facc15;
}

#${ID} .stat{
text-align:center;
padding:8px;
background:#1b293d;
border-radius:8px;
}

#${ID} .stat strong{
display:block;
font-size:25px;
margin-top:5px;
}

</style>

<div style="display:flex;
justify-content:space-between;
align-items:center">

<div>
<div style="font-size:21px;
font-weight:bold;color:#4ade80">
VITÓRIA ALTERNÂNCIA
</div>

<div class="muted">
V1.0 • BLOCOS DE 14
</div>
</div>

<button id="vClose">X</button>

</div>

<div id="vStats"></div>

<div id="vSignal"></div>

<div class="card">

<div style="display:flex;
justify-content:space-between">
<b>TECLADO NUMÉRICO</b>
<span class="muted">0 A 36</span>
</div>

<div id="vKeyboard"
class="keypad"
style="margin-top:10px"></div>

<div style="display:flex;
gap:5px;margin-top:10px">

<button id="vUndo"
style="flex:1">
APAGAR ÚLTIMO
</button>

<button id="vReset"
style="flex:1">
ZERAR
</button>

<button id="vCopy"
style="flex:1">
COPIAR
</button>

</div>

</div>

<div id="vCurrent"></div>

<div id="vHistory"></div>

`;

document.body.appendChild(panel);

const $=id=>panel.querySelector("#"+id);

function keyboard(){

let html="";

for(let n=0;n<=36;n++){

let color=n===0?
"#15803d":
RED.includes(n)?
"#b91c1c":
"#20252e";

html+=`
<button class="num"
data-number="${n}"
style="background:${color}">
${n}
</button>`;

}

$("vKeyboard").innerHTML=html;

$("vKeyboard")
.querySelectorAll("[data-number]")
.forEach(btn=>{

btn.onclick=()=>{

H.push(Number(btn.dataset.number));

save();

render();

};

});

}

function drawTimeline(block,state){

let signal=state.active||state.lastResult;

let html="";

for(let i=0;i<14;i++){

let n=block[i];

let bg=n===undefined?
"#192335":"#26354b";

let label="";

if(signal){

let pos=signal.positions.indexOf(i);

if(pos===0||pos===2){

bg="#1d4ed8";
label="T"+signal.a;

}

if(pos===1){

bg="#a16207";
label="T"+signal.b;

}

if(pos===3){

label="T"+signal.b;

bg=signal.status==="GREEN"?
"#15803d":
signal.status==="LOSS"?
"#b91c1c":
"#a16207";

}

}

html+=`
<div class="cell"
style="background:${bg}">

<span class="small">${i+1}</span>

${n===undefined?"–":n}

<span class="small">${label}</span>

</div>`;

}

return `<div class="timeline">${html}</div>`;

}

function render(){

let blocks=[];

for(let i=0;i<H.length;i+=14){
blocks.push(H.slice(i,i+14));
}

let states=blocks.map(simulate);

let G=0;
let L=0;
let seco=0;
let vizinho=0;
let greenBlocks=0;
let failedBlocks=0;

states.forEach(s=>{

if(s.green)greenBlocks++;

if(s.complete&&!s.green){
failedBlocks++;
}

s.attempts.forEach(a=>{

if(a.status==="GREEN"){

G++;

if(a.dry)seco++;
else vizinho++;

}else L++;

});

});

let total=G+L;

$("vStats").innerHTML=`

<div class="card">

<div style="display:grid;
grid-template-columns:repeat(3,1fr);
gap:6px">

<div class="stat">
GREEN
<strong class="green">${G}</strong>
</div>

<div class="stat">
LOSS
<strong class="red">${L}</strong>
</div>

<div class="stat">
ACERTOS
<strong>${total?
(G/total*100).toFixed(1):"0"}%</strong>
</div>

</div>

<div style="margin-top:10px;
line-height:1.7">

NÚMEROS: <b>${H.length}</b><br>

GREEN SECO: <b>${seco}</b> |
VIZINHO: <b>${vizinho}</b><br>

BLOCOS COM GREEN:
<b class="green">${greenBlocks}</b><br>

BLOCOS SEM GREEN:
<b class="red">${failedBlocks}</b>

</div>

</div>`;

let current=blocks.length?
blocks[blocks.length-1]:[];

let state=simulate(current);

let blockNumber=blocks.length||1;

let signal=state.active;

let signalHTML="";

if(state.green){

signalHTML=`

<div class="card"
style="border:2px solid #16a34a;
text-align:center">

<div class="green"
style="font-size:30px;font-weight:bold">
GREEN
</div>

TERMINAL ${state.lastResult.b}<br>

SAIU: ${state.lastResult.result}<br>

${state.lastResult.dry?
"ACERTO SECO":
"ACERTO POR VIZINHO"}

<div style="margin-top:10px">
OBJETIVO DO BLOCO CONCLUÍDO
</div>

<div class="muted">
${14-current.length} casas para o próximo bloco
</div>

</div>`;

}else if(signal){

let remaining=
signal.close+1-current.length;

let entry=remaining===1;

let color=entry?"#22c55e":"#facc15";

signalHTML=`

<div class="card"
style="border:2px solid ${color};
text-align:center">

<div style="color:${color};
font-size:21px;font-weight:bold">

${entry?
"MOMENTO DA ENTRADA":
"FORMAÇÃO IDENTIFICADA"}

</div>

<div style="font-size:52px;
font-weight:bold;color:${color};
margin:10px 0">

T${signal.b}

</div>

<div style="font-size:18px">

T${signal.a} →
T${signal.b} →
T${signal.a} →
<b style="color:${color}">
T${signal.b}
</b>

</div>

<div style="margin-top:10px">

FORMAÇÃO:
${signal.numbers.join(" → ")}

</div>

<div style="margin-top:8px">

ALTERNÂNCIA:
${signal.step} EM ${signal.step}

</div>

<div style="margin-top:8px">

ENTRADA NA CASA:
<b>${signal.close+1}/14</b>

</div>

<div style="font-size:20px;
font-weight:bold;
margin:12px 0;color:${color}">

${entry?
"PRÓXIMO GIRO":
"FALTAM "+remaining+" GIROS"}

</div>

<div class="muted">
TERMINAL + 1 VIZINHO DE CADA LADO
</div>

<div style="margin-top:10px;
font-size:18px;
line-height:1.7">

${coverage(signal.b).join(" • ")}

</div>

</div>`;

}else{

signalHTML=`

<div class="card"
style="text-align:center;
border:2px solid #334155">

<div class="yellow"
style="font-size:20px;font-weight:bold">

${state.complete?
"BLOCO ENCERRADO":
"AGUARDANDO ALTERNÂNCIA"}

</div>

<div style="margin:10px 0">

${state.complete?
"PRÓXIMO NÚMERO ABRE NOVO BLOCO":
"MONITORANDO O MOMENTO"}

</div>

<div class="muted">

1 EM 1 • 2 EM 2 • 3 EM 3

</div>

</div>`;

}

$("vSignal").innerHTML=signalHTML;

$("vCurrent").innerHTML=`

<div class="card">

<div style="display:flex;
justify-content:space-between">

<b>BLOCO ATUAL ${blockNumber}</b>

<b>${current.length}/14</b>

</div>

${drawTimeline(current,state)}

<div class="muted">
${state.green?
"GREEN CONCLUÍDO":
state.complete?
"BLOCO FINALIZADO":
"CASAS RESTANTES: "+(14-current.length)}
</div>

</div>`;

let html="";

for(let i=blocks.length-1;i>=0;i--){

let b=blocks[i];
let s=states[i];

let status=s.green?
"GREEN":
s.complete?
"SEM GREEN":
"EM ANDAMENTO";

let color=s.green?
"#4ade80":
s.complete?
"#fb7185":
"#facc15";

let logs=s.attempts.map(a=>`

<div style="padding:8px 0;
border-bottom:1px solid #293a52">

<div style="display:flex;
justify-content:space-between">

<b>T${a.a} → T${a.b} →
T${a.a} → T${a.b}</b>

<b style="color:${a.status==="GREEN"?
"#4ade80":"#fb7185"}">

${a.status}

</b>

</div>

<div class="muted"
style="margin-top:5px">

${a.step} EM ${a.step} |
CASA ${a.close+1} |
SAIU ${a.result}

</div>

</div>`).join("");

html+=`

<div class="card">

<div style="display:flex;
justify-content:space-between">

<b>LINHA ${i+1} — ${b.length}/14</b>

<b style="color:${color}">
${status}
</b>

</div>

${drawTimeline(b,s)}

${logs}

</div>`;

}

$("vHistory").innerHTML=`

<h3>LINHA DO TEMPO</h3>

${html||"Nenhum número inserido."}

`;

}

$("vClose").onclick=()=>{

save();

panel.remove();

};

$("vUndo").onclick=()=>{

H.pop();

save();

render();

};

$("vReset").onclick=()=>{

if(!confirm("Zerar todo o histórico?"))return;

H=[];

save();

render();

};

$("vCopy").onclick=()=>{

let value=H.slice().reverse().join(" ");

if(navigator.clipboard){

navigator.clipboard.writeText(value)
.catch(()=>prompt("COPIAR HISTÓRICO",value));

}else{

prompt("COPIAR HISTÓRICO",value);

}

};

keyboard();

render();

})();
