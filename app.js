
javascript:(()=>{
const ID="vitoria-confluencia-v1";
if(document.getElementById(ID)){
document.getElementById(ID).remove();
return;
}

const W=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);

const POS=Object.fromEntries(W.map((n,i)=>[n,i]));
const KEY="vitoria-confluencia-v1-data";

let history=[];
let logs=[];
let cycle=null;
let regions=5;
let radius=2;

try{
const s=JSON.parse(localStorage.getItem(KEY)||"{}");
history=Array.isArray(s.history)?s.history.filter(valid):[];
logs=Array.isArray(s.logs)?s.logs:[];
cycle=s.cycle||null;
regions=s.regions||5;
radius=s.radius??2;
}catch(e){}

function valid(n){
return Number.isInteger(n)&&n>=0&&n<=36;
}

function save(){
try{
localStorage.setItem(KEY,JSON.stringify({
history,logs,cycle,regions,radius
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

function terminalNumbers(t){
return W.filter(n=>n%10===t);
}

function terminalCoverage(t){
return new Set(
terminalNumbers(t).flatMap(n=>around(n,1))
);
}

function color(n){
return n===0?"#087b42":
RED.has(n)?"#b91c1c":"#151b26";
}

function analysis(n){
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
coverage:terminalCoverage(terminal(o.value))
}));

const score=Array(37).fill(0);
const reasons=Array.from({length:37},()=>[]);

operations.forEach((o,i)=>{
o.coverage.forEach(n=>{
score[n]++;
reasons[n].push(i+1);
});
});

const ranking=W.map(n=>({
n,
score:score[n],
reasons:reasons[n]
})).sort((a,b)=>
b.score-a.score||POS[a.n]-POS[b.n]
);

const maximum=Math.max(...score);

const naturalRegions=[];
const start=W.findIndex(n=>score[n]<2);

if(start===-1){
naturalRegions.push([...W]);
}else{
let group=[];
for(let k=1;k<=37;k++){
const n=W[(start+k)%37];
if(score[n]>=2){
group.push(n);
}else if(group.length){
naturalRegions.push(group);
group=[];
}
}
if(group.length)naturalRegions.push(group);
}

const natural=naturalRegions.map(numbers=>({
numbers,
peak:Math.max(...numbers.map(n=>score[n])),
total:numbers.reduce((s,n)=>s+score[n],0)
})).sort((a,b)=>
b.peak-a.peak||
b.total-a.total||
b.numbers.length-a.numbers.length
);

const candidates=W
.filter(n=>score[n]>=2)
.map(n=>{
const numbers=around(n,radius);
return {
center:n,
numbers,
peak:score[n],
total:numbers.reduce((s,x)=>s+score[x],0),
strong:numbers.filter(x=>score[x]>=2).length
};
}).sort((a,b)=>
b.peak-a.peak||
b.total-a.total||
b.strong-a.strong||
POS[a.center]-POS[b.center]
);

const selected=[];
const used=new Set();

for(const candidate of candidates){
if(selected.length>=regions)break;

if(candidate.numbers.some(n=>used.has(n))){
continue;
}

selected.push(candidate);
candidate.numbers.forEach(n=>used.add(n));
}

return {
E,C,D,operations,score,reasons,
ranking,maximum,natural,
selected,coverage:[...used]
};
}

function openCycle(){
if(!history.length)return null;

const a=analysis(history.at(-1));

if(!a.coverage.length)return null;

return {
trigger:history.at(-1),
coverage:[...a.coverage],
centers:a.selected.map(r=>r.center),
terminals:a.operations.map(o=>o.t),
stage:0,
results:[]
};
}

function add(n){
if(!valid(n))return;

if(!cycle&&history.length){
cycle=openCycle();
}

history.push(n);

if(cycle){
cycle.results.push(n);
const hit=cycle.coverage.includes(n);

if(hit){
logs.push({
...cycle,
status:cycle.stage===0?"GREEN":"GREEN G1"
});
cycle=null;
}else if(cycle.stage===0){
cycle.stage=1;
}else{
logs.push({...cycle,status:"LOSS"});
cycle=null;
}
}

if(!cycle)cycle=openCycle();

save();
render();
}

function parseNumbers(s){
return (s.match(/-?\d+/g)||[])
.map(Number)
.filter(valid);
}

function importHistory(){
const nums=parseNumbers(
root.querySelector("#import").value
);

if(!nums.length)return;

const order=root.querySelector("#order").value;

history=order==="newest"?nums.reverse():nums;
logs=[];
cycle=openCycle();

save();
render();
}

function replay(){
const source=[...history];
history=[];
logs=[];
cycle=null;

for(const n of source){
if(!cycle&&history.length){
cycle=openCycle();
}

history.push(n);

if(cycle){
cycle.results.push(n);

if(cycle.coverage.includes(n)){
logs.push({
...cycle,
status:cycle.stage===0?"GREEN":"GREEN G1"
});
cycle=null;
}else if(cycle.stage===0){
cycle.stage=1;
}else{
logs.push({...cycle,status:"LOSS"});
cycle=null;
}
}

if(!cycle)cycle=openCycle();
}

save();
render();
}

const host=document.createElement("div");
host.id=ID;
document.body.appendChild(host);

const root=host.attachShadow({mode:"open"});

root.innerHTML=`
<style>
*{box-sizing:border-box}
.panel{
position:fixed;inset:8px;
max-width:680px;margin:auto;
z-index:2147483647;
background:#0b1120;color:#f1f5f9;
border:1px solid #334155;
border-radius:16px;
overflow:auto;
font:14px Arial,sans-serif;
padding:14px;
box-shadow:0 15px 60px #0009
}
h2{font-size:20px;margin:0}
h3{font-size:14px;margin:15px 0 8px;color:#94a3b8}
.header,.row{
display:flex;gap:7px;
align-items:center;flex-wrap:wrap
}
.header{justify-content:space-between}
.card{
background:#151e30;
border:1px solid #29364a;
border-radius:10px;padding:10px;margin-top:10px
}
button,select,input,textarea{
font:inherit;color:#fff;
background:#202c40;
border:1px solid #475569;
border-radius:7px;padding:9px
}
button{cursor:pointer}
button:active{opacity:.65}
textarea{width:100%;min-height:65px;resize:vertical}
input{width:85px}
.primary{background:#0369a1}
.danger{background:#991b1b}
.ball{
display:inline-flex;
align-items:center;justify-content:center;
width:34px;height:34px;
border-radius:6px;
font-weight:bold;
border:1px solid #ffffff22;
color:white
}
.center{outline:2px solid #facc15;outline-offset:1px}
.grid{
display:grid;
grid-template-columns:repeat(7,1fr);
gap:5px
}
.key{
min-height:39px;font-weight:bold;
padding:6px
}
.op{
display:flex;justify-content:space-between;
padding:7px 0;
border-bottom:1px solid #ffffff12
}
.region{
padding:9px 0;
border-bottom:1px solid #ffffff12
}
.small{font-size:11px;color:#94a3b8}
.green{color:#4ade80}
.yellow{color:#facc15}
.red{color:#fb7185}
.stats{
display:grid;
grid-template-columns:repeat(4,1fr);
gap:5px;text-align:center
}
.stat{
background:#0b1120;
border-radius:8px;padding:9px 3px
}
.stat b{display:block;font-size:22px}
.wheel{
display:grid;
grid-template-columns:repeat(7,1fr);
gap:5px
}
.wcell{
border-radius:6px;
padding:7px 2px;
text-align:center;
font-weight:bold;
background:#1e293b
}
.s0{opacity:.45}
.s1{background:#334155}
.s2{background:#075985}
.s3{background:#15803d}
.s4{background:#a16207}
details{margin-top:12px}
summary{cursor:pointer}
.log{
display:flex;
justify-content:space-between;
gap:5px;padding:7px 0;
border-bottom:1px solid #ffffff12
}
</style>

<div class="panel">
<div class="header">
<div>
<h2>VITÓRIA CONFLUÊNCIA</h2>
<div class="small">V1.0 • Matemática + geometria física</div>
</div>
<button id="close">✕</button>
</div>

<div class="card">
<textarea id="import" placeholder="Cole o histórico completo aqui"></textarea>
<div class="row">
<select id="order">
<option value="newest">Mais recente primeiro</option>
<option value="oldest">Mais antigo primeiro</option>
</select>
<button id="load" class="primary">Importar</button>
</div>
</div>

<div class="card">
<div class="row">
<label>Regiões</label>
<select id="regions">
${[1,2,3,4,5].map(n=>`<option>${n}</option>`).join("")}
</select>
<label>Vizinhos</label>
<select id="radius">
<option value="0">0</option>
<option value="1">1 por lado</option>
<option value="2">2 por lado</option>
</select>
</div>
<div class="small">
Configuração aplicada ao próximo ciclo fechado.
</div>
</div>

<div id="output"></div>

<h3>INSERIR RESULTADO</h3>
<div class="row">
<input id="manual" type="number" min="0" max="36" placeholder="0–36">
<button id="add" class="primary">Inserir</button>
<button id="undo">Apagar último</button>
</div>

<div class="grid" id="keyboard"></div>

<details>
<summary>Histórico e controles</summary>
<div class="row" style="margin-top:10px">
<button id="test">Simular histórico</button>
<button id="copy">Copiar normal</button>
<button id="reverse">Copiar invertido</button>
<button id="clear" class="danger">Limpar</button>
</div>
<div id="allhistory"></div>
</details>

<div class="small" style="margin-top:15px">
Simulação estatística. Confluência aritmética não
comprova capacidade de prever giros independentes.
</div>
</div>`;

const $=s=>root.querySelector(s);

function ball(n,center=false){
return `<span class="ball ${center?"center":""}"
style="background:${color(n)}">${n}</span>`;
}

function render(){
$("#regions").value=regions;
$("#radius").value=radius;

const greens=logs.filter(x=>x.status==="GREEN").length;
const gales=logs.filter(x=>x.status==="GREEN G1").length;
const losses=logs.filter(x=>x.status==="LOSS").length;
const total=greens+gales+losses;
const rate=total?((greens+gales)*100/total).toFixed(1):"0.0";

let html=`
<div class="card stats">
<div class="stat green"><b>${greens}</b>GREEN</div>
<div class="stat yellow"><b>${gales}</b>G1</div>
<div class="stat red"><b>${losses}</b>LOSS</div>
<div class="stat"><b>${rate}%</b>Taxa</div>
</div>

<h3>LINHA DO TEMPO • ${history.length} NÚMEROS</h3>
<div class="row">
${history.slice(-14).reverse().map(n=>ball(n)).join("")}
</div>`;

if(history.length){
const a=analysis(history.at(-1));

html+=`
<div class="card">
<h3 style="margin-top:0">GEOMETRIA ATUAL</h3>
<div class="row" style="justify-content:center">
${ball(a.E)} ${ball(a.C,true)} ${ball(a.D)}
</div>
${a.operations.map(o=>`
<div class="op">
<span>${o.name}</span>
<span>${o.value} → <b class="yellow">T${o.t}</b></span>
</div>`).join("")}
</div>

<div class="card">
<h3 style="margin-top:0">CONFLUÊNCIA NATURAL</h3>
${a.natural.length?a.natural.map((r,i)=>`
<div class="region">
<div class="small">
Região ${i+1} • Pico ${r.peak}/4
• Soma ${r.total}
</div>
<div class="row" style="margin-top:6px">
${r.numbers.map(n=>ball(n,a.score[n]===a.maximum)).join("")}
</div>
<div class="small">
Pontuação: ${r.numbers.map(n=>a.score[n]).join(" — ")}
</div>
</div>`).join(""):"Sem sobreposição suficiente"}
</div>

<div class="card">
<h3 style="margin-top:0">REGIÕES EXPANDIDAS</h3>
${a.selected.map((r,i)=>`
<div class="region">
<div class="row">
<b>${i+1}ª • Centro ${r.center}</b>
<span class="yellow">${r.peak}/4</span>
<span class="small">Soma ${r.total}</span>
</div>
<div class="row" style="margin-top:6px">
${r.numbers.map(n=>ball(n,n===r.center)).join("")}
</div>
</div>`).join("")}
<div class="small">
${a.coverage.length} números distintos.
Sem sobreposição entre regiões expandidas.
</div>
</div>

<div class="card">
<h3 style="margin-top:0">CICLO VIRTUAL ATIVO</h3>
${cycle?`
<div class="row">
<b>Gatilho: ${cycle.trigger}</b>
<b class="${cycle.stage?"yellow":"green"}">
${cycle.stage?"GALE 1":"ENTRADA DIRETA"}
</b>
</div>
<div class="small">
Centros: ${cycle.centers.join(" — ")}
</div>
<div class="row" style="margin-top:8px">
${cycle.coverage.map(n=>ball(n)).join("")}
</div>
<div class="small" style="margin-top:8px">
Cobertura: ${cycle.coverage.length}/37
(${(cycle.coverage.length*100/37).toFixed(1)}%)
</div>`:"Sem ciclo ativo"}
</div>

<div class="card">
<h3 style="margin-top:0">MAPA DE CONFLUÊNCIA</h3>
<div class="wheel">
${W.map(n=>`
<div class="wcell s${a.score[n]}">
${n}<br>
<span class="small">${a.score[n]}/4</span>
</div>`).join("")}
</div>
</div>`;
}

html+=`
<div class="card">
<h3 style="margin-top:0">ÚLTIMOS CICLOS</h3>
${logs.slice(-20).reverse().map(l=>`
<div class="log">
<span>${l.trigger} → ${l.results.join(" → ")}</span>
<b class="${l.status==="LOSS"?"red":l.status==="GREEN G1"?"yellow":"green"}">
${l.status}
</b>
</div>`).join("")||"Nenhum ciclo concluído"}
</div>`;

$("#output").innerHTML=html;
$("#allhistory").textContent=history.slice().reverse().join(" ");
}

$("#keyboard").innerHTML=
Array.from({length:37},(_,n)=>
`<button class="key" data-n="${n}"
style="background:${color(n)}">${n}</button>`
).join("");

$("#keyboard").addEventListener("click",e=>{
const b=e.target.closest("[data-n]");
if(b)add(Number(b.dataset.n));
});

$("#close").onclick=()=>host.remove();
$("#load").onclick=importHistory;

$("#add").onclick=()=>{
const v=$("#manual").value;
if(v.trim()!=="")add(Number(v));
$("#manual").value="";
};

$("#manual").addEventListener("keydown",e=>{
if(e.key==="Enter")$("#add").click();
});

$("#regions").onchange=e=>{
regions=Number(e.target.value);
if(!cycle||cycle.stage===0)cycle=openCycle();
save();
render();
};

$("#radius").onchange=e=>{
radius=Number(e.target.value);
if(!cycle||cycle.stage===0)cycle=openCycle();
save();
render();
};

$("#undo").onclick=()=>{
history.pop();
replay();
};

$("#test").onclick=replay;

$("#copy").onclick=()=>{
navigator.clipboard.writeText(
history.slice().reverse().join(" ")
);
};

$("#reverse").onclick=()=>{
navigator.clipboard.writeText(history.join(" "));
};

$("#clear").onclick=()=>{
if(!confirm("Limpar todo o histórico?"))return;
history=[];
logs=[];
cycle=null;
save();
render();
};

if(!cycle&&history.length)cycle=openCycle();

render();

})();
