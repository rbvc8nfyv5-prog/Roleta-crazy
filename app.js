
javascript:(()=>{
const ID="VITORIA_DINAMICA_V31";

if(document.getElementById(ID)){
document.getElementById(ID).remove();
return;
}

const W=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

const mod=(n,m)=>((n%m)+m)%m;

const POS=Array.from({length:37},(_,n)=>W.indexOf(n));

const GEO=Array.from({length:37},(_,n)=>
[-2,-1,0,1,2].map(d=>({
n:W[mod(POS[n]+d,37)],
d,
t:W[mod(POS[n]+d,37)]%10
})));

const TS=GEO.map(g=>[...new Set(g.map(x=>x.t))]);

const has=(n,t)=>TS[n].includes(t);

const offsets=(n,t)=>
GEO[n].filter(x=>x.t===t).map(x=>x.d);

const common=nums=>
Array.from({length:10},(_,t)=>t)
.filter(t=>nums.every(n=>has(n,t)));

const shared=(a,b)=>
TS[a].filter(t=>has(b,t));

const names={
REP:"REPETICAO",
ALT:"ALTERNANCIA - 6 CASA",
BLO:"DUPLAS E BLOCOS",
RET:"QUEBRA E RETORNO",
DIR:"SUBIDA E DESCIDA",
HIS:"REPETICAO HISTORICA",
SEQ:"DESLOCAMENTO"
};

let H=[];
let mode="AUTO";

try{
H=JSON.parse(
localStorage.getItem(ID)||
localStorage.getItem("VITORIA_DINAMICA_V3")||
localStorage.getItem("VITORIA_DINAMICA_V2")||
localStorage.getItem("VITORIA_DINAMICA")||
"[]"
);
}catch(e){}

if(!Array.isArray(H))H=[];

H=H.filter(n=>
Number.isInteger(n)&&n>=0&&n<=36
);

/* =================================
   MOTORES
================================= */

function analyze(h,selected="AUTO"){

const L=h.length;
const signals=[];

function add(t,w,m,desc,nums,terms,ref=[],dir=[],extra={}){

if(t<0||t>9)return;

if(selected!=="AUTO"&&selected!==m)return;

signals.push({
t,w,m,desc,nums,terms,ref,dir,...extra
});

}

if(L<4)return{
target:null,
signals:[],
ranking:[],
best:[],
tied:[]
};

/* =================================
   MOTOR 1 - REPETICAO
================================= */

for(let t=0;t<10;t++){

let run=0;

for(let i=L-1;i>=0&&has(h[i],t);i--){
run++;
}

if(run>=2){

let nums=h.slice(-Math.min(run,14));

add(
t,
Math.min(run,7),
"REP",
`${run} ocorrencias de T${t}`,
nums,
nums.map(()=>t)
);

}

}

/* =================================
   MOTOR 2 - ALTERNANCIA FIXA
   CINCO CASAS + FECHAMENTO NA SEXTA
================================= */

if(L>=5){

const nums=h.slice(-5);

const templates=[
{
name:"SIMPLES ABABAB",
pat:[0,1,0,1,0,1],
weight:7
},
{
name:"DUPLAS AABBAA",
pat:[0,0,1,1,0,0],
weight:7
},
{
name:"TRINCAS AAABBB",
pat:[0,0,0,1,1,1],
weight:7
},
{
name:"CICLO ABCABC",
pat:[0,1,2,0,1,2],
weight:8
}
];

for(let template of templates){

let distinct=Math.max(...template.pat)+1;

for(let a=0;a<10;a++){

for(let b=0;b<10;b++){

if(a===b)continue;

let options=distinct===3?
Array.from({length:10},(_,i)=>i)
.filter(c=>c!==a&&c!==b):
[null];

for(let c of options){

let values=[a,b,c];

let pattern=template.pat.map(i=>values[i]);

let first5=pattern.slice(0,5);

if(!first5.every((t,i)=>has(nums[i],t))){
continue;
}

let target=pattern[5];

let direct=first5.reduce(
(s,t,i)=>s+(nums[i]%10===t?1:0),
0
);

let distance=first5.reduce((s,t,i)=>
s+Math.min(
...offsets(nums[i],t).map(Math.abs)
),0);

let weight=
template.weight+
direct*0.3-
distance*0.1;

add(
target,
weight,
"ALT",
template.name+" | FECHAMENTO NA 6 CASA",
nums,
first5,
[],
[],
{
sixth:true,
pattern,
expectedOffset:null
}
);

}

}

}

}

/* ALTERNANCIA FISICA NA SEXTA CASA */

const physical=[
{
name:"SEGUNDO VIZINHO ALTERNADO",
pat:[-2,2,-2,2,-2,2]
},
{
name:"SEGUNDO VIZINHO INVERSO",
pat:[2,-2,2,-2,2,-2]
},
{
name:"PRIMEIRO VIZINHO ALTERNADO",
pat:[-1,1,-1,1,-1,1]
},
{
name:"PRIMEIRO VIZINHO INVERSO",
pat:[1,-1,1,-1,1,-1]
},
{
name:"SUBIDA E DESCIDA DE DUAS CASAS",
pat:[-2,0,2,0,-2,0]
},
{
name:"DESCIDA E SUBIDA DE DUAS CASAS",
pat:[2,0,-2,0,2,0]
},
{
name:"SUBIDA E DESCIDA DE UMA CASA",
pat:[-1,0,1,0,-1,0]
},
{
name:"DESCIDA E SUBIDA DE UMA CASA",
pat:[1,0,-1,0,1,0]
},
{
name:"SUBIDA CONTINUA COM RETORNO",
pat:[-2,-1,0,1,2,1]
},
{
name:"DESCIDA CONTINUA COM RETORNO",
pat:[2,1,0,-1,-2,-1]
}
];

for(let t=0;t<10;t++){

for(let p of physical){

let first5=p.pat.slice(0,5);

if(!first5.every((d,i)=>
offsets(nums[i],t).includes(d)
)){
continue;
}

add(
t,
9,
"ALT",
p.name+" | FECHAMENTO NA 6 CASA",
nums,
nums.map(()=>t),
[],
first5,
{
sixth:true,
pattern:Array(6).fill(t),
expectedOffset:p.pat[5]
}
);

}

}

}

/* =================================
   MOTOR 3 - BLOCOS
   FORMACOES NAO FIXADAS EM SEIS
================================= */

for(let t=0;t<10;t++){

for(let size=2;size<=4;size++){

for(let b=0;b<10;b++){

if(b===t)continue;

let pat=[
...Array(size).fill(t),
...Array(size).fill(b),
...Array(size).fill(t)
];

if(L>=pat.length){

let nums=h.slice(-pat.length);

if(pat.every((x,i)=>has(nums[i],x))){

add(
b,
size+3,
"BLO",
`T${t} / T${b} / T${t}`,
nums,
pat
);

}

}

}

if(L>=size*4){

let nums=h.slice(-size*4);

let block=(p,x)=>
nums.slice(p,p+size)
.every(n=>has(n,x));

if(block(0,t)&&block(size*2,t)){

for(let b=0;b<10;b++){

if(b===t||!block(size,b))continue;

for(let c=0;c<10;c++){

if(c===t||c===b)continue;

if(block(size*3,c)){

let pat=[
...Array(size).fill(t),
...Array(size).fill(b),
...Array(size).fill(t),
...Array(size).fill(c)
];

add(
t,
size+4,
"BLO",
`T${t} / T${b} / T${t} / T${c}`,
nums,
pat
);

}

}

}

}

}

}

}

/* =================================
   MOTOR 4 - QUEBRA E RETORNO
================================= */

for(let t=0;t<10;t++){

for(let a=2;a<=5;a++){
for(let c=1;c<=5;c++){
for(let gap=1;gap<=3;gap++){

let total=a+c+gap;

if(L<total||total>14)continue;

let nums=h.slice(-total);

let left=nums.slice(0,a);
let mid=nums.slice(a,a+gap);
let right=nums.slice(a+gap);

if(!left.every(n=>has(n,t)))continue;

if(!right.every(n=>has(n,t)))continue;

if(!mid.every(n=>!has(n,t)))continue;

for(let b of common(mid)){

let pat=[
...Array(a).fill(t),
...Array(gap).fill(b),
...Array(c).fill(t)
];

add(
b,
Math.min(a,c)+2,
"RET",
`${a} T${t} / quebra T${b} / ${c} T${t}`,
nums,
pat
);

}

}
}
}

}

/* =================================
   MOTOR 5 - DIRECAO CONTINUA
================================= */

const paths=[
[-2,-1,0,1,2],
[2,1,0,-1,-2]
];

for(let t=0;t<10;t++){

for(let path of paths){

for(let step=1;step<=3;step++){

let len=path.length;

let nums=[];
let dirs=[];
let ok=true;

for(let j=0;j<len-1;j++){

let p=L-step*(len-1-j);

if(p<0){
ok=false;
break;
}

let n=h[p];

if(!offsets(n,t).includes(path[j])){
ok=false;
break;
}

nums.push(n);
dirs.push(path[j]);

}

if(ok){

add(
t,
len+1,
"DIR",
`Direcao ${path.join(" > ")} / intervalo ${step}`,
nums,
nums.map(()=>t),
[],
dirs,
{
expectedOffset:path[len-1]
}
);

}

}

}

}

/* =================================
   MOTOR 6 - HISTORICO
================================= */

for(let lag=5;lag<=Math.min(70,L-1);lag++){

let count=0;

while(
count<14&&
L-1-count-lag>=0&&
shared(
h[L-1-count],
h[L-1-count-lag]
).length
){
count++;
}

if(count<4)continue;

let nums=h.slice(L-count);

let ref=h.slice(
L-count-lag,
L-lag
);

let terms=nums.map((n,i)=>
shared(n,ref[i])
);

let next=h[L-lag];

for(let t of TS[next]){

add(
t,
Math.min(count,10),
"HIS",
`${count} correspondencias / ${lag} giros atras / referencia ${next}`,
nums,
terms,
ref
);

}

}

/* =================================
   MOTOR 7 - DESLOCAMENTO
================================= */

for(let size=1;size<=3;size++){

for(let direction of [-1,1]){

for(let t=0;t<10;t++){

let pat=[
...Array(size).fill(mod(t-2*direction,10)),
...Array(size).fill(mod(t-direction,10)),
...Array(size).fill(t)
];

if(L<pat.length)continue;

let nums=h.slice(-pat.length);

if(pat.every((x,i)=>has(nums[i],x))){

let target=mod(t+direction,10);

add(
target,
size+3,
"SEQ",
`${direction>0?"SUBIDA":"DESCIDA"} de terminais / bloco ${size}`,
nums,
pat
);

}

}

}

}

/* =================================
   CONSOLIDACAO
   SEM CONFLUENCIA OBRIGATORIA
================================= */

let unique=Array.from(
{length:10},
()=>({})
);

for(let s of signals){

let old=unique[s.t][s.m];

if(!old||s.w>old.w){
unique[s.t][s.m]=s;
}

}

let ranking=unique.map((m,t)=>({

t,

score:Object.values(m).reduce(
(a,b)=>a+b.w,0
),

motors:Object.keys(m).length,

patterns:Object.values(m)
.sort((a,b)=>b.w-a.w)

})).sort((a,b)=>
b.score-a.score||
b.motors-a.motors||
a.t-b.t
);

let first=ranking[0];

let tied=ranking.filter(r=>
Math.abs(r.score-first.score)<0.000001&&
r.motors===first.motors
);

let target=null;

if(first.score>0&&tied.length===1){
target=first.t;
}

return{
target,
signals,
ranking,
best:first.patterns,
tied:tied.map(r=>r.t)
};

}

/* =================================
   GEOMETRIA DE 25 NUMEROS
================================= */

function build25(h,a){

if(a.target===null)return{
centers:[],
numbers:[],
groups:[]
};

const score=Array(37).fill(0);

for(let n=0;n<=36;n++){

if(n%10===a.target){
score[n]+=8;
}

for(let g of GEO[n]){

let r=a.ranking.find(x=>x.t===g.t);

score[n]+=(r?.score||0)*
(3-Math.abs(g.d))/3;

}

}

let bestScore=-Infinity;
let bestCenters=[];

for(let start=0;start<37;start++){

let order=Array.from(
{length:37},
(_,i)=>W[mod(start+i,37)]
);

let dp=Array.from(
{length:38},
()=>Array(6).fill(-Infinity)
);

let choice=Array.from(
{length:38},
()=>Array(6).fill(null)
);

dp[0][0]=0;

for(let i=0;i<37;i++){

for(let k=0;k<=5;k++){

if(!Number.isFinite(dp[i][k]))continue;

if(dp[i][k]>dp[i+1][k]){

dp[i+1][k]=dp[i][k];

choice[i+1][k]={
i,k,take:false
};

}

if(k<5&&i+5<=37){

let group=order.slice(i,i+5);

let center=group[2];

let value=
score[center]+
group.reduce(
(s,n)=>s+score[n]*0.25,
0
);

let v=dp[i][k]+value;

if(v>dp[i+5][k+1]){

dp[i+5][k+1]=v;

choice[i+5][k+1]={
i,k,take:true,center
};

}

}

}

}

if(dp[37][5]>bestScore){

let centers=[];

let i=37,k=5;

while(i>0){

let p=choice[i][k];

if(!p)break;

if(p.take){
centers.unshift(p.center);
}

i=p.i;
k=p.k;

}

if(centers.length===5){

bestScore=dp[37][5];

bestCenters=centers;

}

}

}

let groups=bestCenters.map(n=>
GEO[n].map(x=>x.n)
);

let numbers=[...new Set(groups.flat())];

if(numbers.length!==25){

return{
centers:[],
numbers:[],
groups:[]
};

}

return{
centers:bestCenters,
numbers,
groups
};

}

/* =================================
   SIMULACAO SEM OLHAR O FUTURO
================================= */

let cache=new Map();

function evaluate(h,selected){

let key=selected+":"+h.join(",");

if(cache.has(key)){
return cache.get(key);
}

let a=analyze(h,selected);

let g=build25(h,a);

let result={...a,...g};

if(cache.size>3000)cache.clear();

cache.set(key,result);

return result;

}

function simulate(h,selected){

let log=[];

let dryGreen=0,dryLoss=0;

let oneGreen=0,oneLoss=0;

let twoGreen=0,twoLoss=0;

let g25=0,l25=0;

let altGreen=0,altLoss=0;

let skipped=0;

let expected25=0;

for(let i=4;i<h.length;i++){

let a=evaluate(
h.slice(0,i),
selected
);

if(a.target===null){

skipped++;
continue;

}

let n=h[i];

let t=a.target;

let dry=n%10===t;

let one=GEO[n].some(x=>
Math.abs(x.d)<=1&&x.t===t
);

let two=has(n,t);

let hit25=a.numbers.includes(n);

dry?dryGreen++:dryLoss++;

one?oneGreen++:oneLoss++;

two?twoGreen++:twoLoss++;

if(a.numbers.length===25){

hit25?g25++:l25++;

expected25+=25/37;

}

let alt=a.best.find(s=>s.sixth);

let altHit=null;

if(alt){

altHit=alt.expectedOffset!==null&&
alt.expectedOffset!==undefined?

offsets(n,t).includes(alt.expectedOffset):

has(n,t);

altHit?altGreen++:altLoss++;

}

log.push({
giro:i+1,
n,t,dry,one,two,hit25,
altHit,
patterns:a.best,
centers:a.centers,
numbers:a.numbers
});

}

return{
log,
dryGreen,dryLoss,
oneGreen,oneLoss,
twoGreen,twoLoss,
g25,l25,
altGreen,altLoss,
skipped,
expected25
};

}

/* =================================
   INTERFACE
================================= */

const panel=document.createElement("div");

panel.id=ID;

panel.style.cssText=`
position:fixed;
top:2%;
left:2%;
width:96%;
max-width:580px;
max-height:95vh;
overflow:auto;
background:#10151f;
color:white;
border:2px solid #38bdf8;
border-radius:12px;
padding:10px;
z-index:2147483647;
font:14px Arial,sans-serif;
box-sizing:border-box;
`;

document.body.appendChild(panel);

panel.innerHTML=`

<div style="
display:flex;
justify-content:space-between">

<b style="color:#38bdf8;font-size:18px">
VITORIA DINAMICA V3.1
</b>

<button id="close">X</button>

</div>

<details>

<summary>IMPORTAR HISTORICO</summary>

<textarea id="import"
style="
width:100%;
height:70px;
background:#1e293b;
color:white;
box-sizing:border-box"
placeholder="Cole o historico"></textarea>

<button id="normal">NORMAL</button>

<button id="reverse">INVERTIDO</button>

</details>

<div id="history"></div>

<select id="mode" style="
width:100%;
padding:10px;
background:#1e293b;
color:white;
margin:8px 0">

<option value="AUTO">AUTOMATICO</option>

<option value="REP">REPETICAO</option>

<option value="ALT">ALTERNANCIA - 6 CASA</option>

<option value="BLO">DUPLAS E BLOCOS</option>

<option value="RET">QUEBRA E RETORNO</option>

<option value="DIR">SUBIDA E DESCIDA</option>

<option value="HIS">HISTORICO</option>

<option value="SEQ">DESLOCAMENTO</option>

</select>

<div id="current"></div>

<div id="keys" style="
display:grid;
grid-template-columns:repeat(7,1fr);
gap:4px;
margin:8px 0">
</div>

<div style="
display:flex;
gap:4px;
flex-wrap:wrap">

<button id="undo">APAGAR ULTIMO</button>

<button id="copy">COPIAR</button>

<button id="clear">LIMPAR</button>

</div>

<div id="stats"></div>

<h3>LINHA DO TEMPO</h3>

<div id="timeline"></div>

<details>

<summary>RANKING DOS TERMINAIS</summary>

<div id="rank"></div>

</details>

<details>

<summary>TODAS AS FORMACOES</summary>

<div id="patterns"></div>

</details>

`;

const $=s=>panel.querySelector("#"+s);

const red=new Set([
1,3,5,7,9,12,14,16,18,
19,21,23,25,27,30,32,34,36
]);

const color=n=>
n===0?"#15803d":
red.has(n)?"#b91c1c":"#334155";

const palette=[
"#15803d","#2563eb","#7c3aed",
"#b45309","#be185d","#0891b2",
"#475569","#4d7c0f","#9333ea",
"#b91c1c"
];

function ball(n,center=false){

return `<span style="
display:inline-flex;
align-items:center;
justify-content:center;
width:29px;
height:30px;
margin:2px;
background:${color(n)};
border:${center?"2px solid #38bdf8":"1px solid #475569"};
border-radius:5px;
font-weight:bold;
color:white">

${n}

</span>`;

}

function formation(s){

let cells=s.nums.map((n,i)=>{

let term=s.terms[i];

let arr=Array.isArray(term)?
term:[term];

let valid=arr.filter(x=>
x!==null&&x!==undefined
);

let bg=valid.length?
palette[valid[0]]:"#334155";

let directions=valid.flatMap(t=>
offsets(n,t)
);

let ds=[...new Set(directions)];

return `<div style="
min-width:34px;
text-align:center">

${s.sixth?
`<small>${i+1} CASA</small>`:
""}

${ball(n)}

<div style="
background:${bg};
font-size:11px;
padding:5px 1px;
border-radius:4px">

${valid.length?
valid.map(x=>"T"+x).join("/"):
"-"}

</div>

<div style="
font-size:10px;
color:#94a3b8;
margin-top:3px">

${s.dir.length?
(s.dir[i]>0?"+":"")+s.dir[i]:
ds.map(d=>d>0?"+"+d:d).join("/")}

</div>

${s.ref.length?`
<div style="
color:#fbbf24;
font-size:12px">

${s.ref[i]}

</div>`:""}

</div>`;

}).join("");

if(s.sixth){

cells+=`

<div style="
min-width:38px;
text-align:center;
border:1px dashed #4ade80;
border-radius:5px;
padding:2px">

<small>6 CASA</small>

<div style="
background:#15803d;
padding:8px;
margin:3px 0;
border-radius:4px">

?

</div>

<b>T${s.t}</b>

<div style="font-size:10px">

${s.expectedOffset!==null&&
s.expectedOffset!==undefined?

(s.expectedOffset>0?"+":"")+
s.expectedOffset:

"FECHAR"}

</div>

</div>

`;

}

return `<div style="
background:#1e293b;
padding:8px;
margin:5px 0;
border-radius:7px">

<b style="color:#7dd3fc">

${names[s.m]}

</b>

<div style="margin:4px 0">

${s.desc}

</div>

<div style="
display:flex;
gap:3px;
overflow-x:auto;
padding:4px 0">

${cells}

</div>

${s.ref.length?
'<small>Linha amarela: referencia anterior</small>':
''}

<div style="margin-top:5px">

${s.sixth?
"Fechamento simulado":
"Terminal analisado"}:

<b>T${s.t}</b>

</div>

</div>`;

}

function groupView(groups){

return groups.map(g=>`

<div style="
display:flex;
justify-content:center;
align-items:center">

${g.map((n,i)=>ball(n,i===2)).join("")}

</div>

`).join("");

}

function stat(label,g,l){

let total=g+l;

return `<div style="
background:#1e293b;
padding:9px;
margin:4px 0;
border-radius:6px">

<b>${label}</b>

<div style="
display:flex;
justify-content:space-between;
margin-top:5px">

<span style="color:#4ade80">
GREEN ${g}
</span>

<span style="color:#f87171">
LOSS ${l}
</span>

<b>

${total?
(100*g/total).toFixed(2)+"%":
"SEM TESTES"}

</b>

</div>

</div>`;

}

function resultText(hit){

return `<b style="
color:${hit?"#4ade80":"#f87171"}">

${hit?"GREEN":"LOSS"}

</b>`;

}

function save(){

try{
localStorage.setItem(
ID,
JSON.stringify(H)
);
}catch(e){}

}

function render(){

save();

let a=evaluate(H,mode);

let sim=simulate(H,mode);

$("history").innerHTML=`

<p><b>HISTORICO: ${H.length}</b></p>

<div>

${H.slice(-14).reverse()
.map(n=>ball(n)).join("")}

</div>

<small>Mais recente a esquerda</small>

`;

$("current").innerHTML=`

<div style="
background:#172334;
border:1px solid #38bdf8;
padding:10px;
border-radius:9px">

<b style="color:#38bdf8">

PADRAO ATUAL

</b>

${a.target===null?

`<h3>SEM SELECAO UNICA</h3>

<small>

${a.signals.length?
"Formacoes concorrentes.":
"Aguardando formacao."}

</small>`

:

`<h2 style="
text-align:center;
color:#7dd3fc">

TERMINAL T${a.target}

</h2>

<b>TERMINAL SECO</b>

<div style="text-align:center">

${W.filter(n=>n%10===a.target)
.map(n=>ball(n)).join("")}

</div>

<hr style="border-color:#334155">

<b>COBERTURA SIMULADA - 25 NUMEROS</b>

<div style="
text-align:center;
margin:8px 0">

${a.centers.map(n=>ball(n,true)).join("")}

</div>

<small>Cinco alvos destacados</small>

${groupView(a.groups)}

<div style="
text-align:center;
margin-top:8px;
color:#7dd3fc">

${a.numbers.length} numeros distintos

</div>`

}

${a.best.slice(0,3)
.map(formation).join("")}

</div>

`;

$("stats").innerHTML=`

<h3>PLACAR DA SIMULACAO</h3>

${stat(
"ALTERNANCIA - SEXTA CASA",
sim.altGreen,
sim.altLoss
)}

${stat(
"TERMINAL SECO",
sim.dryGreen,
sim.dryLoss
)}

${stat(
"TERMINAL + 1 VIZINHO",
sim.oneGreen,
sim.oneLoss
)}

${stat(
"TERMINAL + 2 VIZINHOS",
sim.twoGreen,
sim.twoLoss
)}

${stat(
"COBERTURA DE 25 NUMEROS",
sim.g25,
sim.l25
)}

<small style="color:#94a3b8">

Giros sem selecao: ${sim.skipped}

<br>

Acertos esperados ao acaso:
${sim.expected25.toFixed(2)}

<br>

Referencia de 25 numeros: 67,57%.

</small>

`;

$("timeline").innerHTML=`

<div style="
border:1px solid #38bdf8;
padding:8px;
border-radius:7px">

<b style="color:#38bdf8">

GIRO ${H.length+1} - ATUAL

</b>

<div style="margin:5px 0">

${a.target===null?
"SEM SELECAO UNICA":
`TERMINAL T${a.target}`}

</div>

${a.best.slice(0,3)
.map(formation).join("")}

${a.target!==null?
groupView(a.groups):
""}

</div>

`+

sim.log.slice(-40).reverse().map(r=>`

<div style="
background:#1e293b;
padding:9px;
margin:6px 0;
border-radius:7px;
border-left:4px solid ${r.hit25?"#22c55e":"#ef4444"}">

<div style="
display:flex;
justify-content:space-between">

<b>GIRO ${r.giro}</b>

<span>SAIU ${ball(r.n)}</span>

</div>

<div style="margin:6px 0">

<b>

${r.patterns.map(s=>names[s.m]).join(" + ")}

</b>

</div>

<div>Terminal T${r.t}</div>

${r.altHit!==null?`

<div style="
display:flex;
justify-content:space-between;
margin:5px 0;
padding:6px;
background:#172334">

<b>SEXTA CASA</b>

${resultText(r.altHit)}

</div>

`:""}

<div style="
display:flex;
justify-content:space-between;
margin:4px 0">

<span>SECO</span>

${resultText(r.dry)}

</div>

<div style="
display:flex;
justify-content:space-between;
margin:4px 0">

<span>1 VIZINHO</span>

${resultText(r.one)}

</div>

<div style="
display:flex;
justify-content:space-between;
margin:4px 0">

<span>2 VIZINHOS</span>

${resultText(r.two)}

</div>

<div style="
display:flex;
justify-content:space-between;
margin:4px 0">

<b>25 NUMEROS</b>

${resultText(r.hit25)}

</div>

${r.patterns.slice(0,1)
.map(formation).join("")}

<details>

<summary>VER TODOS OS DETALHES</summary>

${r.patterns.slice(1)
.map(formation).join("")}

<div>

Alvos:
${r.centers.map(n=>ball(n,true)).join("")}

</div>

<div>

Cobertura:
${r.numbers.map(n=>ball(n)).join("")}

</div>

</details>

</div>

`).join("");

$("rank").innerHTML=a.ranking.map(r=>`

<div style="
display:flex;
align-items:center;
gap:6px;
margin:5px 0">

<b>T${r.t}</b>

<div style="
flex:1;
background:#334155;
height:16px">

<div style="
background:#0284c7;
height:16px;
width:${100*r.score/Math.max(1,a.ranking[0].score)}%">

</div>

</div>

<span>

${r.score.toFixed(1)} pts / ${r.motors} M

</span>

</div>

`).join("");

$("patterns").innerHTML=a.signals
.slice()
.sort((x,y)=>y.w-x.w)
.slice(0,100)
.map(formation)
.join("");

}

/* =================================
   CONTROLES
================================= */

for(let n=0;n<=36;n++){

let b=document.createElement("button");

b.textContent=n;

b.style.cssText=`
background:${color(n)};
color:white;
height:36px;
border:1px solid #475569;
border-radius:5px;
font-weight:bold;
`;

b.onclick=()=>{

H.push(n);
render();

};

$("keys").appendChild(b);

}

function importHistory(reverse){

let nums=($("import").value.match(/-?\d+/g)||[])
.map(Number)
.filter(n=>
Number.isInteger(n)&&n>=0&&n<=36
);

if(reverse)nums.reverse();

if(!nums.length)return;

H=nums;

cache.clear();

$("import").value="";

render();

}

$("normal").onclick=()=>
importHistory(false);

$("reverse").onclick=()=>
importHistory(true);

$("mode").onchange=()=>{

mode=$("mode").value;

render();

};

$("undo").onclick=()=>{

H.pop();

render();

};

$("clear").onclick=()=>{

if(confirm("Limpar todo o historico?")){

H=[];

cache.clear();

render();

}

};

$("copy").onclick=()=>{

let txt=H.slice().reverse().join(" ");

if(navigator.clipboard){

navigator.clipboard.writeText(txt)
.catch(()=>prompt("Copie:",txt));

}else{

prompt("Copie:",txt);

}

};

$("close").onclick=()=>
panel.remove();

render();

})();
