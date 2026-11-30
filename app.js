
javascript:(()=>{
const ID="VITORIA_DINAMICA";
if(document.getElementById(ID)){
document.getElementById(ID).remove();
return;
}

const W=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

const terminals=n=>{
let i=W.indexOf(n);
return [...new Set([
W[(i+36)%37]%10,
n%10,
W[(i+1)%37]%10
])];
};

const coverage=t=>W.filter(n=>terminals(n).includes(t));
const has=(n,t)=>terminals(n).includes(t);
const shared=(a,b)=>terminals(a).filter(t=>has(b,t));

let H=[];
try{
H=JSON.parse(localStorage.getItem(ID)||"[]");
}catch(e){}
if(!Array.isArray(H))H=[];
H=H.filter(n=>Number.isInteger(n)&&n>=0&&n<=36);

function analyze(h){

const L=h.length;
const signals=[];
const scores=Array(10).fill(0);

function add(t,w,motor,description){
if(t<0||t>9)return;
signals.push({t,w,motor,description});
scores[t]+=w;
}

if(L<8)return {signals,scores,target:null};

const recent=h.slice(-14);

for(let t=0;t<10;t++){

/* MOTOR 1: REPETICAO */

let run=0;

for(let j=L-1;j>=0&&has(h[j],t);j--){
run++;
}

if(run>=3){
add(t,Math.min(run,6),
"REPETICAO",
`${run} ocorrencias consecutivas de T${t}`);
}

/* MOTOR 2: ALTERNANCIA ESPACADA */

for(let step=2;step<=3;step++){

let count=0;
let pos=L-step;

while(pos>=Math.max(0,L-14)&&has(h[pos],t)){
count++;
pos-=step;
}

if(count>=3){
add(t,count+1,
"ALTERNANCIA",
`T${t}: ${count} ocorrencias a cada ${step} casas`);
}

}

/* MOTOR 3: BLOCOS E DUPLAS */

for(let size=2;size<=4;size++){

for(let b=0;b<10;b++){

if(b===t)continue;

let pattern=[
...Array(size).fill(t),
...Array(size).fill(b),
...Array(size).fill(t)
];

if(pattern.length>L)continue;

let part=h.slice(-pattern.length);

if(pattern.every((x,j)=>has(part[j],x))){
add(b,size+2,
"BLOCOS",
`T${t} / T${b} / T${t}, blocos de ${size}`);
}

}

if(L>=size*4){

let part=h.slice(-size*4);

const block=(start,x)=>
part.slice(start,start+size).every(n=>has(n,x));

if(block(0,t)&&block(size*2,t)){

for(let b=0;b<10;b++){
if(b===t||!block(size,b))continue;

for(let c=0;c<10;c++){
if(c===t||c===b)continue;

if(block(size*3,c)){
add(t,size+3,
"BLOCOS",
`T${t} / T${b} / T${t} / T${c}`);
}

}

}

}

}

}

/* MOTOR 4: QUEBRA E RETORNO */

for(let left=2;left<=5;left++){
for(let right=2;right<=5;right++){
for(let gap=1;gap<=2;gap++){

let total=left+right+gap;

if(L<total)continue;

let p=h.slice(-total);
let a=p.slice(0,left);
let b=p.slice(left,left+gap);
let c=p.slice(left+gap);

if(!a.every(n=>has(n,t)))continue;
if(!c.every(n=>has(n,t)))continue;
if(!b.every(n=>!has(n,t)))continue;

let options=terminals(b[0]).filter(
x=>b.every(n=>has(n,x))
);

for(let x of options){
add(x,Math.min(left,right)+1,
"QUEBRA E RETORNO",
`T${t}: ${left} + quebra ${gap} + ${right}`);
}

}
}
}

}

/* MOTOR 5: REPETICAO HISTORICA */

for(let lag=8;lag<=14;lag++){

let count=0;

while(
count<14 &&
L-1-count-lag>=0 &&
shared(
h[L-1-count],
h[L-1-count-lag]
).length
){
count++;
}

if(count<5)continue;

let ref=h[L-lag];

for(let t of terminals(ref)){
add(t,count,
"HISTORICO",
`${count} correspondencias, ${lag} giros atras; referencia ${ref}`);
}

}

/* CONSOLIDACAO POR MOTOR */

let unique=Array.from({length:10},()=>({}));

for(let s of signals){
unique[s.t][s.motor]=Math.max(
unique[s.t][s.motor]||0,s.w
);
}

let ranking=unique.map((m,t)=>({
t,
score:Object.values(m).reduce((a,b)=>a+b,0),
motors:Object.keys(m).length
})).sort((a,b)=>
b.score-a.score||
b.motors-a.motors||
a.t-b.t
);

let first=ranking[0];
let second=ranking[1];

let target=null;

if(
first.motors>=2 &&
first.score>second.score &&
first.score>=6
){
target=first.t;
}

return {
target,
signals,
ranking,
scores,
recent
};

}

/* SIMULACAO SEM OLHAR O FUTURO */

function simulate(h){

let log=[];
let green=0;
let loss=0;

for(let i=14;i<h.length;i++){

let a=analyze(h.slice(0,i));

if(a.target===null)continue;

let t=a.target;
let n=h[i];
let hit=has(n,t);

if(hit)green++;
else loss++;

log.push({
giro:i+1,
t,
n,
hit
});

}

return {green,loss,log};

}

/* INTERFACE */

const panel=document.createElement("div");

panel.id=ID;

panel.style.cssText=`
position:fixed;
top:3%;
left:3%;
width:94%;
max-width:560px;
max-height:94vh;
overflow:auto;
background:#10151f;
color:white;
border:2px solid #38bdf8;
border-radius:14px;
padding:12px;
z-index:2147483647;
font:14px Arial,sans-serif;
box-sizing:border-box;
box-shadow:0 10px 40px #0009;
`;

document.body.appendChild(panel);

panel.innerHTML=`
<div style="display:flex;justify-content:space-between;align-items:center">
<b style="color:#38bdf8;font-size:17px">
VITORIA - LEITURA DINAMICA
</b>
<button id="vdclose">X</button>
</div>

<p style="color:#94a3b8">
Laboratorio de simulacao historica
</p>

<textarea id="vdimport"
style="width:100%;height:65px;background:#1e293b;color:white;box-sizing:border-box"
placeholder="Cole os numeros aqui"></textarea>

<div style="display:flex;gap:5px;margin:7px 0">
<button id="vdnormal">IMPORTAR NORMAL</button>
<button id="vdreverse">INVERTIDO</button>
</div>

<div id="vdhistory"></div>

<div id="vdkeys"
style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:10px 0">
</div>

<div style="display:flex;gap:5px;flex-wrap:wrap">
<button id="vdundo">APAGAR ULTIMO</button>
<button id="vdcopy">COPIAR</button>
<button id="vdclear">LIMPAR</button>
</div>

<div id="vdresult"></div>
<div id="vdrank"></div>
<div id="vdpatterns"></div>
<div id="vdstats"></div>
<div id="vdlog"></div>
`;

const $=s=>panel.querySelector("#"+s);

const red=new Set([
1,3,5,7,9,12,14,16,18,
19,21,23,25,27,30,32,34,36
]);

const color=n=>
n===0?"#15803d":
red.has(n)?"#b91c1c":"#273449";

function ball(n){
return `<span style="
display:inline-flex;
justify-content:center;
align-items:center;
background:${color(n)};
color:white;
width:29px;height:29px;
border-radius:5px;
margin:2px;font-weight:bold
">${n}</span>`;
}

function save(){
try{
localStorage.setItem(ID,JSON.stringify(H));
}catch(e){}
}

function render(){

save();

$("vdhistory").innerHTML=`
<p>HISTORICO: ${H.length} numeros</p>
<div>${H.slice(-14).reverse().map(ball).join("")}</div>
<small>Mais recente a esquerda</small>
`;

let a=analyze(H);
let sim=simulate(H);

$("vdresult").innerHTML=`
<div style="
background:#1e293b;
padding:12px;
border-radius:8px;
margin:10px 0;
text-align:center">
<div>LEITURA EXPERIMENTAL</div>
<h2 style="color:#38bdf8">
${a.target===null?
"AGUARDANDO CONFLUENCIA":
"TERMINAL "+a.target}
</h2>
<div>
${a.target===null?"":
coverage(a.target).map(ball).join("")}
</div>
</div>
`;

$("vdrank").innerHTML=`
<h3>RANKING DOS TERMINAIS</h3>
${(a.ranking||[]).map(r=>`
<div style="display:flex;align-items:center;gap:6px;margin:5px 0">
<b style="width:28px">T${r.t}</b>
<div style="flex:1;background:#263244;height:17px;border-radius:3px">
<div style="
background:#0284c7;
height:17px;
width:${100*r.score/Math.max(1,a.ranking[0].score)}%;
border-radius:3px"></div>
</div>
<span>${r.score} pts / ${r.motors} M</span>
</div>
`).join("")}
`;

$("vdpatterns").innerHTML=`
<h3>FORMACOES ENCONTRADAS</h3>
${a.signals.length?
a.signals.slice().sort((x,y)=>y.w-x.w).map(s=>`
<div style="
padding:7px;
margin:4px 0;
background:#1e293b;
border-left:3px solid #38bdf8">
<b>T${s.t} - ${s.motor}</b>
<br>${s.description}
<br><small>Peso: ${s.w}</small>
</div>
`).join(""):
"Nenhuma formacao encontrada"}
`;

let total=sim.green+sim.loss;
let rate=total?100*sim.green/total:0;

$("vdstats").innerHTML=`
<h3>SIMULACAO HISTORICA</h3>
<div style="display:flex;justify-content:space-around;background:#1e293b;padding:10px;border-radius:8px">
<div style="color:#4ade80">
GREEN<br><b>${sim.green}</b>
</div>
<div style="color:#f87171">
LOSS<br><b>${sim.loss}</b>
</div>
<div>
ACERTO<br><b>${rate.toFixed(2)}%</b>
</div>
</div>
<p style="color:#94a3b8;font-size:12px">
Resultado retrospectivo. Nao comprova vantagem futura.
</p>
`;

$("vdlog").innerHTML=`
<h3>LINHA DO TEMPO</h3>
${sim.log.slice(-30).reverse().map(r=>`
<div style="padding:5px;border-bottom:1px solid #334155">
Giro ${r.giro} |
T${r.t} |
Saiu ${r.n} |
<b style="color:${r.hit?"#4ade80":"#f87171"}">
${r.hit?"GREEN":"LOSS"}
</b>
</div>
`).join("")}
`;

}

for(let n=0;n<=36;n++){

let b=document.createElement("button");

b.textContent=n;

b.style.cssText=`
background:${color(n)};
color:white;
height:34px;
border:1px solid #475569;
border-radius:5px;
font-weight:bold;
`;

b.onclick=()=>{
H.push(n);
render();
};

$("vdkeys").appendChild(b);

}

function importHistory(reverse){

let nums=($("vdimport").value.match(/-?\d+/g)||[])
.map(Number)
.filter(n=>Number.isInteger(n)&&n>=0&&n<=36);

if(reverse)nums.reverse();

if(!nums.length)return;

H=nums;
$("vdimport").value="";
render();

}

$("vdnormal").onclick=()=>importHistory(false);
$("vdreverse").onclick=()=>importHistory(true);

$("vdundo").onclick=()=>{
H.pop();
render();
};

$("vdclear").onclick=()=>{
if(confirm("Limpar todo o historico?")){
H=[];
render();
}
};

$("vdcopy").onclick=()=>{
let txt=H.slice().reverse().join(" ");
if(navigator.clipboard){
navigator.clipboard.writeText(txt).catch(()=>prompt("Copie:",txt));
}else{
prompt("Copie:",txt);
}
};

$("vdclose").onclick=()=>panel.remove();

panel.querySelectorAll("button").forEach(b=>{
b.style.cursor="pointer";
});

render();

})();
