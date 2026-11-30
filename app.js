javascript:(()=>{
const ID="vitoria-confluencia-v3";

if(document.getElementById(ID)){
document.getElementById(ID).remove();
return;
}

const W=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);

const POS=Object.fromEntries(W.map((n,i)=>[n,i]));

const KEY="vitoria-confluencia-v3-data";

const cache=new Map();

let history=[];
let cycle=null;
let logs=[];

function valid(n){
return Number.isInteger(n)&&n>=0&&n<=36;
}

try{
const data=JSON.parse(
localStorage.getItem(KEY)||
localStorage.getItem("vitoria-confluencia-v2-data")||
localStorage.getItem("vitoria-confluencia-v1-data")||
"{}"
);

history=Array.isArray(data.history)?
data.history.filter(valid):[];

}catch(e){}

function save(){
try{
localStorage.setItem(KEY,JSON.stringify({
history,cycle,logs
}));
}catch(e){}
}

function around(n,r=2){
const p=POS[n];

return Array.from(
{length:r*2+1},
(_,i)=>W[(p+i-r+37)%37]
);
}

function terminal(n){
return Math.abs(n)%10;
}

function color(n){
return n===0?"#087b42":
RED.has(n)?"#b91c1c":"#151b26";
}

/* MOTOR INTERNO */

function analyze(n){

if(cache.has(n)){
return cache.get(n);
}

const E=W[(POS[n]+36)%37];
const C=n;
const D=W[(POS[n]+1)%37];

const operations=[
E+C,
D*C,
E+D-C,
Math.abs(D-C)
];

const terminals=operations.map(terminal);

const exact=new Set(
operations.map(Math.abs).filter(valid)
);

const main=new Set(
W.filter(x=>terminals.includes(x%10))
);

const score=Array(37).fill(0);

for(const t of terminals){

const covered=new Set();

for(const x of W){

if(x%10!==t)continue;

around(x,1).forEach(
v=>covered.add(v)
);

}

covered.forEach(x=>score[x]++);

}

/* PRIORIDADE DOS RESULTADOS EXATOS */

const candidates=W.map((center,index)=>{

const numbers=around(center,2);

const exactCount=numbers.filter(
x=>exact.has(x)
).length;

const mainCount=numbers.filter(
x=>main.has(x)
).length;

const sum=numbers.reduce(
(s,x)=>s+score[x],0
);

const strong=numbers.filter(
x=>score[x]>=2
).length;

return {
center,
index,
numbers,
exactCount,
mainCount,
sum,
strong,
weight:
exactCount*1000000+
mainCount*10000+
sum*100+
strong*10+
score[center]
};

});

/* CINCO REGIÕES SEM SOBREPOSIÇÃO */

let best=null;
let bestWeight=-Infinity;

function search(start,chosen,used,weight){

if(chosen.length===5){

if(weight>bestWeight){

bestWeight=weight;
best=chosen.slice();

}

return;
}

const remaining=5-chosen.length;

for(let i=start;i<=37-remaining;i++){

const r=candidates[i];

if(r.numbers.some(x=>used.has(x))){
continue;
}

r.numbers.forEach(x=>used.add(x));

chosen.push(r);

search(
i+1,
chosen,
used,
weight+r.weight
);

chosen.pop();

r.numbers.forEach(x=>used.delete(x));

}

}

search(0,[],new Set(),0);

const regions=(best||[]).sort((a,b)=>
b.exactCount-a.exactCount||
b.mainCount-a.mainCount||
b.sum-a.sum||
a.index-b.index
);

const coverage=[
...new Set(
regions.flatMap(r=>r.numbers)
)
];

const result={
trigger:n,
operations,
terminals,
exact:[...exact],
main:[...main],
score,
regions,
coverage
};

cache.set(n,result);

return result;

}

/* CICLO VIRTUAL */

function openCycle(){

if(!history.length)return null;

const a=analyze(history.at(-1));

return {
trigger:a.trigger,
regions:a.regions,
coverage:a.coverage,
stage:0,
results:[]
};

}

function process(n){

if(!valid(n))return;

if(!cycle&&history.length){
cycle=openCycle();
}

history.push(n);

if(cycle){

cycle.results.push(n);

if(cycle.coverage.includes(n)){

logs.push({
...cycle,
status:cycle.stage===0?
"GREEN":"GREEN G1"
});

cycle=null;

}else if(cycle.stage===0){

cycle.stage=1;

}else{

logs.push({
...cycle,
status:"LOSS"
});

cycle=null;

}

}

if(!cycle){
cycle=openCycle();
}

}

function rebuild(source){

history=[];
cycle=null;
logs=[];

for(const n of source){
process(n);
}

save();

}

function add(n){

if(!valid(n))return;

process(n);
save();
render();

}

/* INTERFACE LIMPA */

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
max-width:600px;
margin:auto;
z-index:2147483647;
background:#0b1120;
color:#f1f5f9;
border:1px solid #334155;
border-radius:16px;
padding:12px;
overflow:auto;
font:14px Arial,sans-serif
}

.header{
display:flex;
justify-content:space-between;
align-items:center;
gap:5px;
margin-bottom:12px
}

h2{
font-size:18px;
margin:0
}

button,textarea,select,input{
font:inherit;
color:#fff;
background:#202c40;
border:1px solid #475569;
border-radius:7px;
padding:9px
}

button{cursor:pointer}

.row{
display:flex;
align-items:center;
gap:5px;
flex-wrap:wrap
}

.ball{
display:inline-flex;
align-items:center;
justify-content:center;
width:35px;
height:35px;
border-radius:6px;
font-weight:bold;
border:1px solid #ffffff22
}

.center{
outline:2px solid #facc15;
outline-offset:1px
}

.region{
display:flex;
align-items:center;
justify-content:center;
gap:8px;
margin:9px 0
}

.regionLabel{
width:24px;
color:#94a3b8;
font-weight:bold
}

.grid{
display:grid;
grid-template-columns:repeat(7,1fr);
gap:5px;
margin-top:10px
}

.key{
min-height:43px;
font-weight:bold;
font-size:16px;
padding:5px
}

.title{
font-size:12px;
color:#94a3b8;
font-weight:bold;
margin:12px 0 8px
}

.status{
text-align:center;
font-size:16px;
font-weight:bold;
padding:9px;
border-radius:8px;
background:#172033;
margin:10px 0
}

.green{color:#4ade80}
.yellow{color:#facc15}
.red{color:#fb7185}

.small{
font-size:11px;
color:#94a3b8
}

details{
margin-top:12px
}

summary{
cursor:pointer;
color:#94a3b8;
font-size:12px
}

textarea{
width:100%;
min-height:65px;
margin-top:8px
}

.primary{background:#0369a1}

</style>

<div class="panel">

<div class="header">
<h2>VITÓRIA V3.0</h2>
<button id="close">✕</button>
</div>

<div id="output"></div>

<div class="grid" id="keyboard"></div>

<div class="row"
style="margin-top:10px;justify-content:center">

<button id="undo">Apagar último</button>

<button id="copy">Copiar histórico</button>

</div>

<details>
<summary>Importar histórico</summary>

<textarea id="import"
placeholder="Cole os números"></textarea>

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

</details>

<div class="small"
style="margin-top:12px;text-align:center">

Simulação virtual • Sem vantagem
preditiva comprovada.

</div>

</div>`;

const $=s=>root.querySelector(s);

function ball(n,center=false){

return \`<span class="ball
\${center?"center":""}"
style="background:\${color(n)}">
\${n}</span>\`;

}

function render(){

let html="";

if(history.length){

html+=\`
<div class="row"
style="justify-content:center">
\${history.slice(-7).reverse()
.map(n=>ball(n)).join("")}
</div>\`;

}

if(cycle){

html+=\`
<div class="status
\${cycle.stage?"yellow":"green"}">

\${cycle.stage?"GALE 1":"ENTRADA VIRTUAL"}

</div>

<div class="small"
style="text-align:center">

Gatilho: \${cycle.trigger}
• \${cycle.coverage.length} números

</div>

\${cycle.regions.map((r,i)=>\`

<div class="region">

<span class="regionLabel">
\${i+1}ª
</span>

\${r.numbers.map(n=>
ball(n,n===r.center)
).join("")}

</div>

\`).join("")}

\`;

}else{

html+=\`
<div class="status">
Insira o primeiro número
</div>\`;

}

const last=logs.at(-1);

if(last){

html+=\`
<div class="small"
style="text-align:center">

Último ciclo:

<span class="\${
last.status==="LOSS"?"red":
last.status==="GREEN G1"?
"yellow":"green"
}">

\${last.status}

</span>

</div>\`;

}

$("#output").innerHTML=html;

}

$("#keyboard").innerHTML=
Array.from({length:37},(_,n)=>\`

<button class="key"
data-n="\${n}"
style="background:\${color(n)}">

\${n}

</button>

\`).join("");

$("#keyboard").addEventListener(
"click",e=>{

const b=e.target.closest("[data-n]");

if(b){
add(Number(b.dataset.n));
}

});

$("#close").onclick=()=>{
host.remove();
};

$("#undo").onclick=()=>{

rebuild(history.slice(0,-1));

render();

};

$("#load").onclick=()=>{

const nums=(
$("#import").value.match(/-?\\d+/g)||[]
).map(Number).filter(valid);

if(!nums.length)return;

rebuild(
$("#order").value==="newest"?
nums.reverse():nums
);

$("#import").value="";

render();

};

$("#copy").onclick=async()=>{

const text=history.slice()
.reverse().join(" ");

try{

await navigator.clipboard.writeText(text);

}catch(e){

const t=document.createElement("textarea");

t.value=text;

root.appendChild(t);

t.select();

document.execCommand("copy");

t.remove();

}

};

rebuild([...history]);

render();

})();
