
javascript:(()=>{
const ID="VITORIA_DINAMICA_V35";

if(document.getElementById(ID)){
document.getElementById(ID).remove();
return;
}

const W=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

const R=n=>Array.from({length:n},(_,i)=>i);
const mod=(n,m)=>((n%m)+m)%m;
const D=[-1,0,1];
const G=[-2,-1,0,1,2];

const MIN=6;
const WINDOW=14;

const POS=R(37).map(n=>W.indexOf(n));

const neighbor=(n,d)=>
W[mod(POS[n]+d,37)];

const exact=(n,d)=>
neighbor(n,d)%10;

const TS=R(37).map(n=>
[...new Set(D.map(d=>exact(n,d)))]);

const has=(n,t)=>TS[n].includes(t);

const covered=(n,t,r)=>
D.some(d=>Math.abs(d)<=r&&exact(n,d)===t);

const signed=d=>d>0?"+"+d:String(d);

const refName=d=>
d===0?"SECO":"V1 "+signed(d);

const names={
REP:"REPETICAO",
ALT:"ALTERNANCIA",
FIX:"REPETICAO FISICA",
BLO:"DUPLAS E BLOCOS",
RET:"QUEBRA E RETORNO",
DIR:"SUBIDA E DESCIDA",
HIS:"HISTORICO",
SEQ:"DESLOCAMENTO",
TRE:"TENDENCIA"
};

let H=[];
let mode="AUTO";
let useTrend=true;

try{
for(let key of [
ID,
"VITORIA_DINAMICA_V34",
"VITORIA_DINAMICA_V33",
"VITORIA_DINAMICA_V32",
"VITORIA_DINAMICA_V31",
"VITORIA_DINAMICA_V3",
"VITORIA_DINAMICA_V2",
"VITORIA_DINAMICA"
]){
let saved=localStorage.getItem(key);
if(saved!==null){
H=JSON.parse(saved);
break;
}
}
}catch(e){}

if(!Array.isArray(H))H=[];

H=H.filter(n=>
Number.isInteger(n)&&n>=0&&n<=36
);

/* TENDENCIA - SOMENTE SECO E V1 */

const baseline=R(10).map(t=>[
W.filter(n=>n%10===t).length/37,
W.filter(n=>has(n,t)).length/37
]);

function trend(history){

let h=history.slice(-WINDOW);

let ranking=R(10).map(t=>{

let dry=h.filter(n=>n%10===t).length;
let one=h.filter(n=>has(n,t)).length;

let physical=D.map(d=>({
d,
count:h.filter(n=>exact(n,d)===t).length
}));

let score=
3*(dry-h.length*baseline[t][0])+
2*(one-h.length*baseline[t][1]);

return{t,dry,one,physical,score};

}).sort((a,b)=>
b.score-a.score||
b.dry-a.dry||
b.one-a.one||
a.t-b.t
);

return{
ranking,
top:h.length===WINDOW?ranking.slice(0,2):[],
recent:h
};

}

/* REFERENCIAS FIXAS */

const pairs=[
[0,0],
[-1,-1],
[1,1],
[-1,1],
[1,-1]
];

/* MOTOR CENTRAL */

function analyze(history,selected="AUTO",adjust=true){

let h=history.slice(-WINDOW);
let L=h.length;
let signals=[];
let tr=trend(h);

function add(s){

/* REGRA GLOBAL DE FECHAMENTO */

if(!Number.isInteger(s.closing))return;

if(s.closing<MIN)return;

if(s.closing>WINDOW+1)return;

if(s.nums.length!==s.closing-1)return;

if(s.nums.length>L)return;

if(s.t<0||s.t>9)return;

if(!D.includes(s.expectedOffset))return;

if(s.dir.some(d=>d!==null&&!D.includes(d)))return;

if(selected!=="AUTO"&&selected!==s.m)return;

signals.push(s);

}

/* VALIDACAO DE FORMACOES COMPLETAS
   MENOS A ULTIMA CASA */

function template(m,pattern,desc,weight){

let closing=pattern.length;

if(closing<MIN||closing-1>L)return;

let nums=h.slice(-(closing-1));

for(let dirs of pairs){

let values=[null,null];
let valid=true;

for(let i=0;i<nums.length;i++){

let symbol=pattern[i];
let t=exact(nums[i],dirs[symbol]);

if(values[symbol]===null){
values[symbol]=t;
}else if(values[symbol]!==t){
valid=false;
break;
}

}

if(!valid)continue;

if(values.some(v=>v===null))continue;

if(values[0]===values[1])continue;

let symbol=pattern[closing-1];

add({
m,
t:values[symbol],
w:weight,
desc,
closing,
nums,
terms:pattern.slice(0,-1).map(p=>values[p]),
dir:pattern.slice(0,-1).map(p=>dirs[p]),
expectedOffset:dirs[symbol]
});

}

}

/* MOTOR 1 - REPETICAO
   MINIMO DE CINCO CASAS OBSERVADAS */

for(let d of D){

for(let closing=6;closing<=15;closing++){

if(L<closing-1)continue;

let nums=h.slice(-(closing-1));
let t=exact(nums[0],d);

if(!nums.every(n=>exact(n,d)===t))continue;

add({
m:"REP",
t,
w:closing,
desc:"REPETICAO CONTINUA",
closing,
nums,
terms:nums.map(()=>t),
dir:nums.map(()=>d),
expectedOffset:d
});

}

}

/* MOTOR 2 - ALTERNANCIA DE DOIS TERMINAIS */

for(let closing of [6,8,10,12,14]){

template(
"ALT",
R(closing).map(i=>i%2),
"ALTERNANCIA SIMPLES",
closing+2
);

}

/* MOTOR 3 - REPETICAO FISICA
   INTERVALOS 1, 2 E 3 */

for(let step of [1,2,3]){

let closing=step===1?6:step*3;

if(L<closing-1)continue;

let nums=h.slice(-(closing-1));

let positions=R(closing-1)
.filter(i=>(i+1)%step===0);

for(let d of D){

let t=exact(nums[positions[0]],d);

if(!positions.every(i=>
exact(nums[i],d)===t
))continue;

add({
m:"FIX",
t,
w:step===1?7:6,
desc:"REPETICAO FISICA / INTERVALO "+step,
closing,
nums,
terms:nums.map((n,i)=>
positions.includes(i)?t:null),
dir:nums.map((n,i)=>
positions.includes(i)?d:null),
expectedOffset:d
});

}

}

/* MOTOR 4 - DUPLAS E BLOCOS
   FECHAMENTO ANTES DO ULTIMO ELEMENTO */

for(let size of [2,3,4,5]){

for(let blocks=2;blocks<=7;blocks++){

let closing=size*blocks;

if(closing<MIN||closing>15)continue;

let pattern=R(closing).map(i=>
Math.floor(i/size)%2);

template(
"BLO",
pattern,
"BLOCOS DE "+size+" / "+blocks+" BLOCOS",
closing+1
);

}

}

/* MOTOR 5 - QUEBRA E RETORNO
   A... B... A... FECHAMENTO DE B */

for(let left=2;left<=5;left++){

for(let gap=1;gap<=3;gap++){

for(let right=2;right<=5;right++){

let closing=left+gap+right+1;

if(closing<MIN||closing>15)continue;

let pattern=[
...Array(left).fill(0),
...Array(gap).fill(1),
...Array(right).fill(0),
1
];

template(
"RET",
pattern,
"QUEBRA E RETORNO "+left+"/"+gap+"/"+right,
Math.min(left,right)+5
);

}

}

}

/* MOTOR 6 - DIRECAO FISICA
   APENAS PRIMEIROS VIZINHOS */

const paths=[
[-1,0,1,0,-1,0],
[1,0,-1,0,1,0],
[-1,1,-1,1,-1,1],
[1,-1,1,-1,1,-1],
[-1,0,1,-1,0,1],
[1,0,-1,1,0,-1],
[-1,-1,1,1,-1,-1],
[1,1,-1,-1,1,1],
[-1,-1,1,1,-1,-1,1,1],
[1,1,-1,-1,1,1,-1,-1]
];

for(let path of paths){

let closing=path.length;

if(L<closing-1)continue;

let nums=h.slice(-(closing-1));

let t=exact(nums[0],path[0]);

if(!nums.every((n,i)=>
exact(n,path[i])===t
))continue;

add({
m:"DIR",
t,
w:closing+2,
desc:"DIRECAO "+path.map(signed).join(" > "),
closing,
nums,
terms:nums.map(()=>t),
dir:path.slice(0,-1),
expectedOffset:path[closing-1]
});

}

/* MOTOR 7 - HISTORICO
   SOMENTE DENTRO DOS 14 GIROS
   MINIMO DE CINCO CORRESPONDENCIAS */

for(let closing=6;closing<=14;closing++){

let length=closing-1;

if(L<length)continue;

let nums=h.slice(-length);

for(let lag=closing;lag<=L-length;lag++){

let start=L-length-lag;
let end=start+length;

if(start<0||end>=L)continue;

let ref=h.slice(start,end);
let next=h[end];

for(let d of D){

let terms=nums.map(n=>exact(n,d));

if(!ref.every((n,i)=>
exact(n,d)===terms[i]
))continue;

add({
m:"HIS",
t:exact(next,d),
w:closing,
desc:"CORRESPONDENCIA HISTORICA EXATA",
closing,
nums,
terms,
dir:nums.map(()=>d),
expectedOffset:d,
ref
});

}

}

}

/* MOTOR 8 - DESLOCAMENTO
   FECHAMENTO DO BLOCO SEGUINTE */

for(let size of [1,2,3,4]){

for(let blocks=2;blocks<=7;blocks++){

let closing=size*blocks;

if(closing<MIN||closing>15)continue;

if(L<closing-1)continue;

let nums=h.slice(-(closing-1));

for(let direction of [-1,1]){

for(let d of D){

let first=exact(nums[0],d);

let pattern=R(closing).map(i=>
mod(first+direction*Math.floor(i/size),10));

if(!nums.every((n,i)=>
exact(n,d)===pattern[i]
))continue;

add({
m:"SEQ",
t:pattern[closing-1],
w:closing,
desc:(direction>0?"SUBIDA":"DESCIDA")+
" / BLOCO "+size,
closing,
nums,
terms:pattern.slice(0,-1),
dir:nums.map(()=>d),
expectedOffset:d
});

}

}

}

}

/* TENDENCIA NAO CRIA FECHAMENTO SOZINHA */

if(selected==="TRE"){
signals=[];
}

/* REMOVER DUPLICACOES */

let unique=new Map();

for(let s of signals){

let key=[
s.m,
s.t,
s.closing,
s.expectedOffset,
s.terms.join(","),
s.dir.join(",")
].join("|");

let old=unique.get(key);

if(!old||s.w>old.w)unique.set(key,s);

}

signals=[...unique.values()];

/* RANKING DOS TERMINAIS */

let ranking=R(10).map(t=>{

let candidates=signals.filter(s=>s.t===t);

let motors={};

for(let s of candidates){

if(!motors[s.m]||motors[s.m].w<s.w){
motors[s.m]=s;
}

}

let patterns=Object.values(motors)
.sort((a,b)=>b.w-a.w);

let base=patterns.reduce((sum,s)=>sum+s.w,0);

let position=tr.top.findIndex(r=>r.t===t);

let bonus=adjust&&base>0?
position===0?2:
position===1?1:0:0;

return{
t,
base,
bonus,
score:base+bonus,
patterns,
motors:patterns.length
};

}).sort((a,b)=>
b.score-a.score||
b.motors-a.motors||
a.t-b.t
);

let first=ranking[0];

let tied=ranking.filter(r=>
r.score===first.score&&r.motors===first.motors
);

let target=first.score>0&&tied.length===1?
first.t:null;

return{
target,
signals,
ranking,
trend:tr,
best:target===null?[]:first.patterns,
tied:tied.map(r=>r.t)
};

}

/* GEOMETRIA - SEGUNDO VIZINHO
   UTILIZADO SOMENTE NESTA FUNCAO */

function build25(a){

if(a.target===null){
return{centers:[],groups:[],numbers:[]};
}

let score=R(37).map(n=>{

let value=n%10===a.target?8:0;

for(let d of D){

let t=exact(n,d);

let r=a.ranking.find(x=>x.t===t);

value+=(r?.score||0)*(d===0?2:1);

}

for(let s of a.best){

if(exact(n,s.expectedOffset)===s.t){
value+=s.w;
}

}

return value;

});

let bestScore=-Infinity;
let centers=[];

for(let start=0;start<37;start++){

let order=R(37).map(i=>
W[mod(start+i,37)]);

let dp=R(38).map(()=>
Array(6).fill(-Infinity));

let path=R(38).map(()=>
Array(6).fill(null));

dp[0][0]=0;
path[0][0]=[];

for(let i=0;i<37;i++){

for(let k=0;k<=5;k++){

if(!Number.isFinite(dp[i][k]))continue;

if(dp[i][k]>dp[i+1][k]){

dp[i+1][k]=dp[i][k];
path[i+1][k]=path[i][k];

}

if(k===5||i+5>37)continue;

let group=order.slice(i,i+5);
let center=group[2];

let value=score[center]+
group.reduce((sum,n)=>sum+score[n]*0.25,0);

let v=dp[i][k]+value;

if(v>dp[i+5][k+1]){

dp[i+5][k+1]=v;

path[i+5][k+1]=[
...path[i][k],center
];

}

}

}

if(dp[37][5]>bestScore){

bestScore=dp[37][5];
centers=path[37][5]||[];

}

}

let groups=centers.map(n=>
G.map(d=>neighbor(n,d)));

let numbers=[...new Set(groups.flat())];

return{centers,groups,numbers};

}

/* CACHE */

let cache=new Map();

function evaluate(h,selected,adjust){

let recent=h.slice(-WINDOW);

let key=[
selected,
adjust,
recent.join(",")
].join("|");

if(cache.has(key))return cache.get(key);

let a=analyze(recent,selected,adjust);

let result={...a,...build25(a)};

if(cache.size>4000)cache.clear();

cache.set(key,result);

return result;

}

/* VALIDACAO DO FECHAMENTO */

function checkPattern(s,n){

return exact(n,s.expectedOffset)===s.t;

}

/* SIMULACAO SEM CONSULTAR RESULTADO FUTURO */

function simulate(h,selected,adjust){

let log=[];

let stats={
dry:[0,0],
one:[0,0],
g25:[0,0],
exact:[0,0]
};

let byMotor={};
let byClosing={};

for(let m of Object.keys(names)){
byMotor[m]=[0,0];
}

for(let c=6;c<=15;c++){
byClosing[c]=[0,0];
}

let skipped=0;

function count(pair,hit){
pair[hit?0:1]++;
}

function uniqueBest(candidates){

if(!candidates.length)return null;

let max=Math.max(...candidates.map(s=>s.w));

let best=candidates.filter(s=>s.w===max);

let keys=new Set(best.map(s=>
s.t+":"+s.expectedOffset));

return keys.size===1?best[0]:null;

}

for(let i=14;i<h.length;i++){

let a=evaluate(
h.slice(Math.max(0,i-WINDOW),i),
selected,
adjust
);

let n=h[i];

for(let m of Object.keys(names)){

let best=uniqueBest(
a.signals.filter(s=>s.m===m)
);

if(best){

count(byMotor[m],checkPattern(best,n));

}

}

for(let c=6;c<=15;c++){

let best=uniqueBest(
a.signals.filter(s=>s.closing===c)
);

if(best){

count(byClosing[c],checkPattern(best,n));

}

}

if(a.target===null){

skipped++;

log.push({
giro:i+1,
n,
skipped:true
});

continue;

}

let dry=n%10===a.target;
let one=has(n,a.target);
let hit25=a.numbers.includes(n);

let primary=a.best[0];

let exactHit=primary?
checkPattern(primary,n):null;

count(stats.dry,dry);
count(stats.one,one);

if(a.numbers.length===25){
count(stats.g25,hit25);
}

if(exactHit!==null){
count(stats.exact,exactHit);
}

log.push({
giro:i+1,
n,
t:a.target,
dry,
one,
hit25,
exactHit,
patterns:a.best,
groups:a.groups,
centers:a.centers,
trend:a.trend.top
});

}

return{
stats,
byMotor,
byClosing,
log,
skipped
};

}

/* INTERFACE */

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

<div style="display:flex;justify-content:space-between">

<b style="font-size:18px;color:#38bdf8">
VITORIA DINAMICA V3.5
</b>

<button id="close">X</button>

</div>

<p style="color:#7dd3fc">
FECHAMENTOS A PARTIR DA SEXTA CASA
</p>

<details>

<summary>IMPORTAR HISTORICO</summary>

<textarea id="import"
style="width:100%;height:75px;box-sizing:border-box;background:#1e293b;color:white"
placeholder="Cole os numeros"></textarea>

<button id="normal">NORMAL - ANTIGO PRIMEIRO</button>

<button id="reverse">INVERTIDO - RECENTE PRIMEIRO</button>

</details>

<div id="history"></div>

<div id="trend"></div>

<select id="mode"
style="width:100%;padding:10px;background:#1e293b;color:white;margin:8px 0">

<option value="AUTO">AUTOMATICO</option>

${Object.entries(names).map(([k,v])=>
`<option value="${k}">${v}</option>`
).join("")}

</select>

<label style="display:block;margin:8px 0">

<input type="checkbox" id="adjust" checked>

CRUZAR COM TENDENCIA

</label>

<div id="current"></div>

<div id="keys"
style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:8px 0">
</div>

<div style="display:flex;gap:5px;flex-wrap:wrap">

<button id="undo">APAGAR ULTIMO</button>

<button id="copy">COPIAR</button>

<button id="clear">LIMPAR</button>

</div>

<div id="stats"></div>

<h3>LINHA DO TEMPO</h3>

<div id="timeline"></div>

<details>

<summary>PLACAR POR MOTOR</summary>

<div id="motorStats"></div>

</details>

<details>

<summary>PLACAR POR CASA DE FECHAMENTO</summary>

<div id="closingStats"></div>

</details>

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
width:29px;height:30px;
margin:2px;
background:${color(n)};
border:${center?"2px solid #38bdf8":"1px solid #475569"};
border-radius:5px;
font-weight:bold;color:white">

${n}

</span>`;

}

function formation(s,result=null){

let cells=s.nums.map((n,i)=>{

let t=s.terms[i];
let d=s.dir[i];

return `<div style="min-width:36px;text-align:center">

<small>${i+1} CASA</small>

${ball(n)}

<div style="
background:${t===null?"#475569":palette[t]};
padding:5px 2px;
border-radius:4px">

${t===null?"X":"T"+t}

</div>

<small style="color:#94a3b8">

${d===null?"-":refName(d)}

</small>

${s.ref?
`<div style="color:#fbbf24">${s.ref[i]}</div>`:
""}

</div>`;

}).join("");

let bg=result===null?
"#0369a1":
checkPattern(s,result)?
"#15803d":"#b91c1c";

cells+=`

<div style="
min-width:45px;
text-align:center;
border:1px dashed #38bdf8;
border-radius:5px;padding:3px">

<small>${s.closing} CASA</small>

<div style="
background:${bg};
padding:9px;
margin:3px 0;
border-radius:4px">

${result===null?"?":result}

</div>

<b>T${s.t}</b>

<div style="font-size:10px">

${refName(s.expectedOffset)}

</div>

</div>

`;

let exactNumbers=W.filter(n=>
exact(n,s.expectedOffset)===s.t);

return `<div style="
background:#1e293b;
padding:8px;
margin:6px 0;
border-radius:7px">

<b style="color:#7dd3fc">

${names[s.m]}

</b>

<div>${s.desc}</div>

<div style="color:#fbbf24;margin:5px 0">

FECHAMENTO: ${s.closing} CASA

</div>

<div style="
display:flex;
gap:3px;
overflow-x:auto;
padding:5px 0">

${cells}

</div>

<div>

REFERENCIA EXATA: T${s.t} |
${refName(s.expectedOffset)}

</div>

<div>

${exactNumbers.map(n=>ball(n)).join("")}

</div>

</div>`;

}

function groupView(groups){

return groups.map(g=>`

<div style="display:flex;justify-content:center">

${g.map((n,i)=>ball(n,i===2)).join("")}

</div>

`).join("");

}

function stat(label,pair){

let [g,l]=pair;
let total=g+l;

return `<div style="
background:#1e293b;
padding:8px;
margin:4px 0;
border-radius:6px">

<b>${label}</b>

<div style="
display:flex;
justify-content:space-between;
margin-top:5px">

<span style="color:#4ade80">GREEN ${g}</span>

<span style="color:#f87171">LOSS ${l}</span>

<b>${total?
(100*g/total).toFixed(2)+"%":
"SEM TESTES"}</b>

</div>

</div>`;

}

function resultLine(label,hit){

if(hit===null)return "";

return `<div style="
display:flex;
justify-content:space-between;
margin:5px 0">

<span>${label}</span>

<b style="color:${hit?"#4ade80":"#f87171"}">

${hit?"GREEN":"LOSS"}

</b>

</div>`;

}

function save(){

try{

localStorage.setItem(ID,JSON.stringify(H));

}catch(e){}

}

function render(){

save();

let a=evaluate(H,mode,useTrend);

let sim=simulate(H,mode,useTrend);

$("history").innerHTML=`

<p><b>HISTORICO: ${H.length}</b></p>

<div>

${H.slice(-14).reverse().map(n=>ball(n)).join("")}

</div>

<small>Mais recente a esquerda</small>

`;

$("trend").innerHTML=`

<div style="
background:#172334;
padding:10px;
border-radius:8px;
margin:8px 0">

<b style="color:#38bdf8">

TENDENCIA - ULTIMOS 14 GIROS

</b>

${a.trend.top.length?

a.trend.top.map((r,i)=>`

<div style="
background:#1e293b;
padding:8px;
margin-top:6px;
border-radius:5px">

<b style="font-size:18px;color:#7dd3fc">

${i+1} - T${r.t}

</b>

<div>

SECO: ${r.dry}/14 |
V1: ${r.one}/14

</div>

<div>

${r.physical.map(p=>
refName(p.d)+": "+p.count
).join(" | ")}

</div>

</div>

`).join(""):

"AGUARDANDO 14 GIROS"}

</div>

`;

let match=a.trend.top.some(r=>r.t===a.target);

$("current").innerHTML=`

<div style="
background:#172334;
border:1px solid #38bdf8;
padding:10px;
border-radius:9px">

<b style="color:#38bdf8">

PADRAO ATUAL - SIMULACAO

</b>

${a.target===null?

`<h3>SEM FECHAMENTO SELECIONADO</h3>

<small>

${a.signals.length?
"Formacoes concorrentes":
"Nenhuma formacao valida"}

</small>`:

`<h2 style="text-align:center;color:#7dd3fc">

TERMINAL T${a.target}

</h2>

<div style="text-align:center;color:${match?"#4ade80":"#fbbf24"}">

${match?
"COINCIDE COM A TENDENCIA":
"FORA DA TENDENCIA"}

</div>

<b>TERMINAL SECO</b>

<div>

${W.filter(n=>n%10===a.target)
.map(n=>ball(n)).join("")}

</div>

${a.best.slice(0,3)
.map(s=>formation(s)).join("")}

<hr style="border-color:#334155">

<b>COBERTURA SIMULADA - 25 NUMEROS</b>

<div style="text-align:center">

${a.centers.map(n=>ball(n,true)).join("")}

</div>

${groupView(a.groups)}

<div style="text-align:center;color:#7dd3fc">

${a.numbers.length} NUMEROS DISTINTOS

</div>`

}

</div>

`;

$("stats").innerHTML=`

<h3>PLACAR DA SIMULACAO</h3>

${stat("FECHAMENTO EXATO",sim.stats.exact)}

${stat("TERMINAL SECO",sim.stats.dry)}

${stat("TERMINAL + PRIMEIRO VIZINHO",sim.stats.one)}

${stat("COBERTURA DE 25 NUMEROS",sim.stats.g25)}

<small>

Giros sem selecao: ${sim.skipped}

<br>

Probabilidade teorica de 25 numeros: 67,57%.

</small>

`;

$("motorStats").innerHTML=
Object.keys(names).map(m=>
stat(names[m],sim.byMotor[m])
).join("");

$("closingStats").innerHTML=
Object.entries(sim.byClosing).map(([c,p])=>
stat("FECHAMENTO NA "+c+" CASA",p)
).join("");

$("timeline").innerHTML=`

<div style="
border:1px solid #38bdf8;
padding:8px;
border-radius:7px">

<b style="color:#38bdf8">

GIRO ${H.length+1} - ATUAL

</b>

<p>

${a.target===null?
"SEM FECHAMENTO":
"TERMINAL T"+a.target}

</p>

${a.best.slice(0,3)
.map(s=>formation(s)).join("")}

</div>

`+

sim.log.slice(-40).reverse().map(r=>{

if(r.skipped){

return `<div style="
background:#1e293b;
padding:8px;
margin:5px 0;
border-radius:6px">

GIRO ${r.giro} | SAIU ${ball(r.n)}

<div>SEM FECHAMENTO SELECIONADO</div>

</div>`;

}

return `<div style="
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

<div>

TERMINAL T${r.t}

</div>

${resultLine("FECHAMENTO EXATO",r.exactHit)}

${resultLine("SECO",r.dry)}

${resultLine("PRIMEIRO VIZINHO",r.one)}

${resultLine("25 NUMEROS",r.hit25)}

${r.patterns.slice(0,1)
.map(s=>formation(s,r.n)).join("")}

<details>

<summary>FORMACAO COMPLETA</summary>

${r.patterns.slice(1)
.map(s=>formation(s,r.n)).join("")}

${groupView(r.groups)}

</details>

</div>`;

}).join("");

$("rank").innerHTML=a.ranking.map(r=>`

<div style="
display:flex;
align-items:center;
gap:6px;
margin:5px 0">

<b>T${r.t}</b>

<div style="flex:1;background:#334155;height:16px">

<div style="
background:#0284c7;
height:16px;
width:${100*r.score/Math.max(1,a.ranking[0].score)}%">
</div>

</div>

<span>${r.base} + ${r.bonus}</span>

</div>

`).join("");

$("patterns").innerHTML=a.signals
.slice()
.sort((x,y)=>y.w-x.w)
.slice(0,100)
.map(s=>formation(s))
.join("");

}

/* CONTROLES */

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

$("normal").onclick=()=>importHistory(false);

$("reverse").onclick=()=>importHistory(true);

$("mode").onchange=()=>{

mode=$("mode").value;

render();

};

$("adjust").onchange=()=>{

useTrend=$("adjust").checked;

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

$("close").onclick=()=>panel.remove();

render();

})();
