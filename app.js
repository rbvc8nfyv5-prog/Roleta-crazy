
javascript:(()=>{
const ID="vitoria-confluencia-v2";
if(document.getElementById(ID)){
document.getElementById(ID).remove();
return;
}

const W=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const POS=Object.fromEntries(W.map((n,i)=>[n,i]));

const KEY="vitoria-confluencia-v2-data";
const OLD="vitoria-confluencia-v1-data";

let history=[];
let logs=[];
let naturalLogs=[];
let cycle=null;
let naturalCycle=null;
let opened={};
let cache=new Map();

function valid(n){
return Number.isInteger(n)&&n>=0&&n<=36;
}

try{
const s=JSON.parse(
localStorage.getItem(KEY)||
localStorage.getItem(OLD)||
"{}"
);
history=Array.isArray(s.history)?
s.history.filter(valid):[];
opened=s.opened||{};
}catch(e){}

function save(){
try{
localStorage.setItem(KEY,JSON.stringify({
history,logs,naturalLogs,
cycle,naturalCycle,opened
}));
}catch(e){}
}

function terminal(n){
return Math.abs(n)%10;
}

function around(n,r=1){
const p=POS[n];
return Array.from(
{length:2*r+1},
(_,i)=>W[(p+i-r+37)%37]
);
}

function coverage(t){
return new Set(
W.filter(n=>n%10===t)
.flatMap(n=>around(n,1))
);
}

function color(n){
return n===0?"#087b42":
RED.has(n)?"#b91c1c":"#151b26";
}

/* SELEÇÃO CONJUNTA DE CINCO REGIÕES */

function optimize(score){

const candidates=W.map((n,i)=>{
const numbers=around(n,2);

const total=numbers.reduce(
(s,x)=>s+score[x],0
);

const strong=numbers.filter(
x=>score[x]>=2
).length;

return {
center:n,
index:i,
numbers,
peak:score[n],
total,
strong,
weight:total*100+strong*10+score[n]
};
});

let best=null;

/* Examina todas as combinações
válidas de cinco blocos disjuntos. */

function search(start,chosen,used,value){

if(chosen.length===5){

if(!best||value>best.value){
best={
value,
regions:chosen.slice()
};
}

return;
}

const remaining=5-chosen.length;

for(let i=start;i<=37-remaining;i++){

const c=candidates[i];

if(c.numbers.some(n=>used.has(n))){
continue;
}

c.numbers.forEach(n=>used.add(n));
chosen.push(c);

search(
i+1,
chosen,
used,
value+c.weight
);

chosen.pop();
c.numbers.forEach(n=>used.delete(n));
}
}

search(0,[],new Set(),0);

return (best?.regions||[])
.sort((a,b)=>
b.peak-a.peak||
b.total-a.total||
b.strong-a.strong||
a.index-b.index
);
}

/* MOTOR MATEMÁTICO ORIGINAL */

function analysis(n){

if(cache.has(n))return cache.get(n);

const p=POS[n];

const E=W[(p+36)%37];
const C=n;
const D=W[(p+1)%37];

const operations=[
{name:"E + C",value:E+C},
{name:"D × C",value:D*C},
{name:"E + D − C",value:E+D-C},
{name:"|D − C|",value:Math.abs(D-C)}
].map(o=>({
...o,
t:terminal(o.value),
coverage:coverage(terminal(o.value))
}));

const score=Array(37).fill(0);
const reasons=Array.from(
{length:37},()=>[]
);

operations.forEach((o,i)=>{
o.coverage.forEach(n=>{
score[n]++;
reasons[n].push(i+1);
});
});

const maximum=Math.max(...score);

/* CONFLUÊNCIA NATURAL REAL */

const groups=[];
const start=W.findIndex(n=>score[n]<2);

if(start===-1){
groups.push([...W]);
}else{

let group=[];

for(let k=1;k<=37;k++){

const n=W[(start+k)%37];

if(score[n]>=2){
group.push(n);
}else if(group.length){
groups.push(group);
group=[];
}
}

if(group.length)groups.push(group);
}

const natural=groups.map(numbers=>({
numbers,
peak:Math.max(
...numbers.map(n=>score[n])
),
total:numbers.reduce(
(s,n)=>s+score[n],0
)
})).sort((a,b)=>
b.peak-a.peak||
b.total-a.total||
b.numbers.length-a.numbers.length
);

/* CINCO CENTROS EXPANDIDOS */

const selected=optimize(score);

const expandedCoverage=[
...new Set(
selected.flatMap(r=>r.numbers)
)
];

const naturalCoverage=[
...new Set(
natural.flatMap(r=>r.numbers)
)
];

/* CINCO DESTAQUES NATURAIS
E COMPLEMENTARES */

const highlights=[];

for(const r of natural){

if(highlights.length===5)break;

const center=r.numbers.slice().sort(
(a,b)=>score[b]-score[a]||
POS[a]-POS[b]
)[0];

highlights.push({
center,
numbers:r.numbers,
peak:r.peak,
total:r.total,
type:"NATURAL"
});
}

const highlighted=new Set(
highlights.flatMap(r=>r.numbers)
);

const complement=W.slice().sort(
(a,b)=>score[b]-score[a]||
POS[a]-POS[b]
);

for(const n of complement){

if(highlights.length===5)break;
if(highlighted.has(n))continue;

highlights.push({
center:n,
numbers:[n],
peak:score[n],
total:score[n],
type:"COMPLEMENTAR"
});

highlighted.add(n);
}

const result={
E,C,D,
operations,
score,reasons,
maximum,
natural,
highlights,
selected,
expandedCoverage,
naturalCoverage
};

cache.set(n,result);

return result;
}

/* CICLOS INDEPENDENTES */

function openCycle(type){

if(!history.length)return null;

const trigger=history.at(-1);
const a=analysis(trigger);

const numbers=type==="natural"?
a.naturalCoverage:
a.expandedCoverage;

if(!numbers.length)return null;

return {
trigger,
type,
coverage:[...numbers],
centers:a.selected.map(r=>r.center),
terminals:a.operations.map(o=>o.t),
stage:0,
results:[]
};
}

function advance(c,n,target){

if(!c)return null;

c.results.push(n);

if(c.coverage.includes(n)){

target.push({
...c,
status:c.stage===0?
"GREEN":"GREEN G1"
});

return null;
}

if(c.stage===0){
c.stage=1;
return c;
}

target.push({
...c,
status:"LOSS"
});

return null;
}

function process(n){

if(!valid(n))return;

if(!cycle&&history.length){
cycle=openCycle("expanded");
}

if(!naturalCycle&&history.length){
naturalCycle=openCycle("natural");
}

history.push(n);

cycle=advance(cycle,n,logs);

naturalCycle=advance(
naturalCycle,n,naturalLogs
);

if(!cycle){
cycle=openCycle("expanded");
}

if(!naturalCycle){
naturalCycle=openCycle("natural");
}
}

function add(n){
if(!valid(n))return;
process(n);
save();
render();
}

function rebuild(source){

history=[];
logs=[];
naturalLogs=[];
cycle=null;
naturalCycle=null;

for(const n of source){
process(n);
}

save();
}

function replay(){
rebuild([...history]);
render();
}

/* INTERFACE */

const host=document.createElement("div");
host.id=ID;
document.body.appendChild(host);

const root=host.attachShadow({mode:"open"});

root.innerHTML=`
<style>

*{box-sizing:border-box}

.panel{
position:fixed;
inset:8px;
max-width:680px;
margin:auto;
z-index:2147483647;
background:#0b1120;
color:#f1f5f9;
border:1px solid #334155;
border-radius:16px;
overflow:auto;
font:14px Arial,sans-serif;
padding:12px;
box-shadow:0 15px 60px #0009
}

h2{font-size:19px;margin:0}

h3{
font-size:13px;
margin:14px 0 8px;
color:#94a3b8
}

.header,.row{
display:flex;
gap:6px;
align-items:center;
flex-wrap:wrap
}

.header{
justify-content:space-between
}

.card{
background:#151e30;
border:1px solid #29364a;
border-radius:10px;
padding:10px;
margin-top:9px
}

button,select,input,textarea{
font:inherit;
color:#fff;
background:#202c40;
border:1px solid #475569;
border-radius:7px;
padding:9px
}

button{cursor:pointer}

textarea{
width:100%;
min-height:65px;
resize:vertical
}

input{width:85px}

.primary{background:#0369a1}
.danger{background:#991b1b}

.ball{
display:inline-flex;
align-items:center;
justify-content:center;
width:33px;
height:33px;
border-radius:6px;
font-weight:bold;
border:1px solid #ffffff22;
color:white
}

.center{
outline:2px solid #facc15;
outline-offset:1px
}

.grid{
display:grid;
grid-template-columns:repeat(7,1fr);
gap:5px
}

.key{
min-height:39px;
font-weight:bold;
padding:6px
}

.op{
display:flex;
justify-content:space-between;
padding:8px 0;
border-bottom:1px solid #ffffff12
}

.region{
padding:10px 0;
border-bottom:1px solid #ffffff12
}

.small{
font-size:11px;
color:#94a3b8
}

.green{color:#4ade80}
.yellow{color:#facc15}
.red{color:#fb7185}

.stats{
display:grid;
grid-template-columns:repeat(4,1fr);
gap:4px;
text-align:center
}

.stat{
background:#0b1120;
border-radius:8px;
padding:8px 2px
}

.stat b{
display:block;
font-size:20px
}

.wheel{
display:grid;
grid-template-columns:repeat(7,1fr);
gap:5px
}

.wcell{
border-radius:6px;
padding:8px 2px;
text-align:center;
font-weight:bold;
background:#1e293b
}

.s0{opacity:.45}
.s1{background:#334155}
.s2{background:#075985}
.s3{background:#15803d}
.s4{background:#a16207}

details{
background:#151e30;
border:1px solid #29364a;
border-radius:10px;
margin-top:9px;
overflow:hidden
}

summary{
cursor:pointer;
padding:13px 10px;
font-weight:bold;
font-size:12px;
color:#cbd5e1;
list-style:none;
display:flex;
align-items:center;
justify-content:space-between;
gap:6px
}

summary::-webkit-details-marker{
display:none
}

summary::after{
content:"▸";
font-size:19px;
color:#94a3b8
}

details[open]>summary::after{
content:"▾"
}

details[open]>summary{
border-bottom:1px solid #29364a
}

.body{padding:10px}

.log{
display:flex;
justify-content:space-between;
gap:5px;
padding:9px 0;
border-bottom:1px solid #ffffff12
}

.tag{
font-size:10px;
padding:3px 6px;
border-radius:4px;
background:#263449
}

</style>

<div class="panel">

<div class="header">
<div>
<h2>VITÓRIA CONFLUÊNCIA</h2>
<div class="small">
V2.0 • Cinco regiões • 25 números
</div>
</div>
<button id="close">✕</button>
</div>

<details data-section="import">
<summary>IMPORTAR HISTÓRICO</summary>
<div class="body">

<textarea id="import"
placeholder="Cole os números aqui">
</textarea>

<div class="row">
<select id="order">
<option value="newest">
Mais recente primeiro
</option>
<option value="oldest">
Mais antigo primeiro
</option>
</select>

<button id="load" class="primary">
Importar
</button>
</div>

</div>
</details>

<div id="output"></div>

<h3>INSERIR RESULTADO</h3>

<div class="row">
<input id="manual"
type="number"
min="0"
max="36"
placeholder="0–36">

<button id="add" class="primary">
Inserir
</button>

<button id="undo">
Apagar último
</button>
</div>

<div class="grid"
id="keyboard"
style="margin-top:8px">
</div>

<details data-section="history">
<summary>HISTÓRICO E CONTROLES</summary>

<div class="body">
<div class="row">
<button id="test">Simular histórico</button>
<button id="copy">Copiar normal</button>
<button id="reverse">Copiar invertido</button>
<button id="clear" class="danger">Limpar</button>
</div>

<div id="allhistory"
style="margin-top:10px;line-height:1.8">
</div>
</div>
</details>

<div class="small" style="margin-top:14px">
Simulação virtual. Frequência de acertos
não comprova vantagem financeira.
</div>

</div>`;

const $=s=>root.querySelector(s);

function ball(n,center=false){

return `<span class="ball
${center?"center":""}"
style="background:${color(n)}">
${n}</span>`;
}

function section(id,title,body,def=false){

const isOpen=opened[id]??def;

return `
<details data-section="${id}"
${isOpen?"open":""}>
<summary>${title}</summary>
<div class="body">${body}</div>
</details>`;
}

function stats(source,title){

const g=source.filter(
x=>x.status==="GREEN"
).length;

const g1=source.filter(
x=>x.status==="GREEN G1"
).length;

const l=source.filter(
x=>x.status==="LOSS"
).length;

const total=g+g1+l;

const rate=total?
((g+g1)*100/total).toFixed(1):
"0.0";

const average=total?
(source.reduce(
(s,x)=>s+x.coverage.length,0
)/total).toFixed(1):
"0";

return `
<div class="card">

<div class="small"
style="margin-bottom:8px">
${title} • ${total} ciclos
</div>

<div class="stats">

<div class="stat green">
<b>${g}</b>GREEN
</div>

<div class="stat yellow">
<b>${g1}</b>G1
</div>

<div class="stat red">
<b>${l}</b>LOSS
</div>

<div class="stat">
<b>${rate}%</b>Taxa
</div>

</div>

<div class="small"
style="margin-top:7px">
Cobertura média: ${average}/37
</div>

</div>`;
}

function cycleHTML(c,title){

if(!c)return `
<div class="region">
<b>${title}</b>
<div class="small">Sem ciclo ativo</div>
</div>`;

return `
<div class="region">

<div class="row">
<b>${title}</b>
<span class="${c.stage?"yellow":"green"}">
${c.stage?"GALE 1":"ENTRADA DIRETA"}
</span>
</div>

<div class="small"
style="margin-top:6px">
Gatilho: ${c.trigger}
• ${c.coverage.length} números
</div>

<div class="small">
Terminais: ${c.terminals.join(" — ")}
</div>

${c.type==="expanded"?`
<div class="small">
Centros: ${c.centers.join(" — ")}
</div>`:""}

<div class="row" style="margin-top:8px">
${c.coverage.map(n=>ball(n)).join("")}
</div>

<div class="small"
style="margin-top:8px">
${c.stage?
"Cobertura congelada até encerrar o G1":
"Aguardando próximo resultado"}
</div>

</div>`;
}

function logsHTML(source){

return source.slice(-20).reverse().map(l=>`
<div class="log">

<div>
${l.trigger} → ${l.results.join(" → ")}
<div class="small">
${l.coverage.length} números cobertos
</div>
</div>

<b class="${
l.status==="LOSS"?"red":
l.status==="GREEN G1"?"yellow":
"green"
}">
${l.status}
</b>

</div>`).join("")||
"Nenhum ciclo concluído";
}

function render(){

let html=stats(
logs,
"PLACAR EXPANDIDO"
);

html+=stats(
naturalLogs,
"PLACAR NATURAL"
);

html+=`
<h3>
LINHA DO TEMPO • ${history.length}
</h3>

<div class="row">
${history.slice(-14).reverse()
.map(n=>ball(n)).join("")}
</div>`;

if(history.length){

const a=analysis(history.at(-1));

/* GEOMETRIA ATUAL */

html+=section(
"geometry",
"GEOMETRIA ATUAL • "+a.C,
`
<div class="row"
style="justify-content:center">
${ball(a.E)}
${ball(a.C,true)}
${ball(a.D)}
</div>

${a.operations.map(o=>`
<div class="op">
<span>${o.name}</span>
<span>
${o.value} →
<b class="yellow">T${o.t}</b>
</span>
</div>`).join("")}
`
);

/* CONFLUÊNCIA NATURAL */

html+=section(
"natural",
"CONFLUÊNCIA NATURAL • "+
a.natural.length+" regiões",
`
${a.highlights.map((r,i)=>`
<div class="region">

<div class="row">
<b>${i+1}ª • Centro ${r.center}</b>
<span class="tag">${r.type}</span>
<span class="yellow">${r.peak}/4</span>
</div>

<div class="row" style="margin-top:8px">
${r.numbers.map(n=>
ball(n,n===r.center)
).join("")}
</div>

<div class="small"
style="margin-top:5px">
Pontuação:
${r.numbers.map(n=>a.score[n]).join(" — ")}
</div>

</div>`).join("")}

<div class="small"
style="margin-top:8px">
${a.natural.length} regiões naturais reais.
Complementares não são contabilizadas
no placar natural.
</div>
`
);

/* CINCO REGIÕES EXPANDIDAS */

html+=section(
"expanded",
"REGIÕES EXPANDIDAS • 5 CENTROS",
`
${a.selected.map((r,i)=>`
<div class="region">

<div class="row">
<b>${i+1}ª • Centro ${r.center}</b>
<span class="yellow">${r.peak}/4</span>
<span class="tag">
${r.peak>=2?
"NATURAL":"COMPLEMENTAR"}
</span>
</div>

<div class="row"
style="margin-top:8px">
${r.numbers.map(n=>
ball(n,n===r.center)
).join("")}
</div>

<div class="small"
style="margin-top:5px">
Pontuação:
${r.numbers.map(n=>a.score[n]).join(" — ")}
• Soma ${r.total}
</div>

</div>`).join("")}

<div class="small"
style="margin-top:8px">
${a.expandedCoverage.length} números distintos.
Cinco regiões sem sobreposição.
</div>
`,
true
);

/* CICLO ATIVO */

html+=section(
"active",
"CICLO VIRTUAL ATIVO • "+
(cycle?.stage?"G1":"DIRETO"),
cycleHTML(cycle,"EXPANDIDO")+
cycleHTML(naturalCycle,"NATURAL"),
true
);

/* MAPA */

html+=section(
"map",
"MAPA DE CONFLUÊNCIA • 37 NÚMEROS",
`
<div class="wheel">

${W.map(n=>`
<div class="wcell s${a.score[n]}">
${n}<br>
<span class="small">
${a.score[n]}/4
</span>
</div>`).join("")}

</div>

<div class="small"
style="margin-top:8px">
0: nenhuma correspondência<br>
1: isolada<br>
2: dupla<br>
3: tripla<br>
4: máxima
</div>
`
);

}

/* ÚLTIMOS CICLOS */

html+=section(
"logs",
"ÚLTIMOS CICLOS • EXPANDIDO",
logsHTML(logs)
);

html+=section(
"naturalLogs",
"ÚLTIMOS CICLOS • NATURAL",
logsHTML(naturalLogs)
);

$("#output").innerHTML=html;

$("#allhistory").textContent=
history.slice().reverse().join(" ");

bindDetails();
}

/* MEMORIZA QUADROS ABERTOS */

function bindDetails(){

root.querySelectorAll(
"details[data-section]"
).forEach(d=>{

const key=d.dataset.section;

if(key in opened){
d.open=opened[key];
}

d.ontoggle=()=>{
if(!d.isConnected)return;
opened[key]=d.open;
save();
};

});
}

/* TECLADO */

$("#keyboard").innerHTML=
Array.from({length:37},(_,n)=>
`<button class="key"
data-n="${n}"
style="background:${color(n)}">
${n}</button>`
).join("");

$("#keyboard").addEventListener(
"click",e=>{

const b=e.target.closest("[data-n]");

if(b)add(Number(b.dataset.n));

});

/* CONTROLES */

$("#close").onclick=()=>host.remove();

$("#load").onclick=()=>{

const nums=(
$("#import").value.match(/-?\d+/g)||[]
).map(Number).filter(valid);

if(!nums.length)return;

const source=$("#order").value==="newest"?
nums.reverse():nums;

rebuild(source);
render();
};

$("#add").onclick=()=>{

const v=$("#manual").value;

if(v.trim()!==""){
add(Number(v));
}

$("#manual").value="";
};

$("#manual").addEventListener(
"keydown",e=>{

if(e.key==="Enter"){
$("#add").click();
}

});

$("#undo").onclick=()=>{

const source=history.slice(0,-1);

rebuild(source);
render();

};

$("#test").onclick=replay;

async function copyText(value){

try{
await navigator.clipboard.writeText(value);
}catch(e){

const t=document.createElement("textarea");
t.value=value;
root.appendChild(t);
t.select();
document.execCommand("copy");
t.remove();

}
}

$("#copy").onclick=()=>{
copyText(history.slice().reverse().join(" "));
};

$("#reverse").onclick=()=>{
copyText(history.join(" "));
};

$("#clear").onclick=()=>{

if(!confirm("Limpar todo o histórico?")){
return;
}

rebuild([]);
render();

};

/* RECUPERA HISTÓRICO DA V1
E RECALCULA COM A NOVA LÓGICA */

rebuild([...history]);
render();

})();
