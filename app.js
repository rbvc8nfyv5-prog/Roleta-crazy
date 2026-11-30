
javascript:(()=>{
const ID="VITORIA_DINAMICA_V34";

if(document.getElementById(ID)){
document.getElementById(ID).remove();
return;
}

const W=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

const mod=(n,m)=>((n%m)+m)%m;
const range=n=>Array.from({length:n},(_,i)=>i);
const D=[-2,-1,0,1,2];
const POS=range(37).map(n=>W.indexOf(n));

const GEO=range(37).map(n=>
D.map(d=>({
n:W[mod(POS[n]+d,37)],
d,
t:W[mod(POS[n]+d,37)]%10
})));

const TS=GEO.map(g=>
[...new Set(g.map(x=>x.t))]);

const exact=(n,d)=>
W[mod(POS[n]+d,37)]%10;

const has=(n,t)=>TS[n].includes(t);

const offsets=(n,t)=>
GEO[n].filter(x=>x.t===t).map(x=>x.d);

const covered=(n,t,r)=>
GEO[n].some(x=>
Math.abs(x.d)<=r&&x.t===t);

const common=nums=>
range(10).filter(t=>
nums.every(n=>has(n,t)));

const shared=(a,b)=>
TS[a].filter(t=>has(b,t));

const signed=d=>d>0?"+"+d:String(d);

const directionName=d=>
d===0?"SECO":
Math.abs(d)===1?
"V1 "+signed(d):
"V2 "+signed(d);

const names={
REP:"REPETICAO",
ALT:"ALTERNANCIA DE DOIS TERMINAIS",
FIX:"REPETICAO FISICA",
BLO:"DUPLAS E BLOCOS",
RET:"QUEBRA E RETORNO",
DIR:"SUBIDA E DESCIDA",
HIS:"HISTORICO",
SEQ:"DESLOCAMENTO",
TRE:"TENDENCIA 14 GIROS"
};

let H=[];
let mode="AUTO";
let useTrend=true;

try{

H=JSON.parse(
localStorage.getItem(ID)||
localStorage.getItem("VITORIA_DINAMICA_V33")||
localStorage.getItem("VITORIA_DINAMICA_V32")||
localStorage.getItem("VITORIA_DINAMICA_V31")||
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

/* TENDENCIA EXCLUSIVA DOS 14 GIROS */

const baseline=range(10).map(t=>
[0,1,2].map(r=>
W.filter(n=>covered(n,t,r)).length/37));

function trend(h){

let recent=h.slice(-14);
let L=recent.length;

let ranking=range(10).map(t=>{

let dry=recent.filter(n=>n%10===t).length;

let one=recent.filter(n=>
covered(n,t,1)).length;

let two=recent.filter(n=>
covered(n,t,2)).length;

let physical=D.map(d=>({
d,
count:recent.filter(n=>
exact(n,d)===t).length
}));

let score=
(dry-L*baseline[t][0])*3+
(one-L*baseline[t][1])*2+
(two-L*baseline[t][2]);

return{
t,dry,one,two,score,physical
};

}).sort((a,b)=>
b.score-a.score||
b.dry-a.dry||
b.one-a.one||
b.two-a.two||
a.t-b.t
);

return{
recent,
ranking,
top:L===14?ranking.slice(0,2):[]
};

}

/* REFERENCIAS FISICAS FIXAS */

function directionSets(k){

let result=[];

function walk(arr,radius){

if(arr.length===k){
result.push(arr);
return;
}

for(let d of D){

if(Math.abs(d)!==radius)continue;

walk([...arr,d],radius);

}

}

for(let r=0;r<=2;r++){
walk([],r);
}

return result;

}

const DIRSETS={
2:directionSets(2)
};

/* MOTORES */

function analyze(h,selected="AUTO",adjust=true){

let L=h.length;
let signals=[];
let forming=[];
let tr=trend(h);

function add(t,w,m,desc,nums,terms,extra={}){

if(t<0||t>9)return;

if(selected!=="AUTO"&&selected!==m)return;

signals.push({
t,w,m,desc,nums,terms,
dir:[],
ref:[],
...extra
});

}

/* MOTOR 1 - REPETICAO */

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
`${run} OCORRENCIAS DE T${t}`,
nums,
nums.map(()=>t)
);

}

}

/* MOTOR 2 - ALTERNANCIA EXATA */

/*
SOMENTE DOIS TERMINAIS.

ABABA > B
AABBA > A
AAABB > B

SEM ABCABC.

FECHAMENTO NA SEXTA CASA.
*/

const templates=[
{
name:"ALTERNANCIA SIMPLES",
pat:[0,1,0,1,0,1]
},
{
name:"ALTERNANCIA DE DUPLAS",
pat:[0,0,1,1,0,0]
},
{
name:"ALTERNANCIA DE TRINCAS",
pat:[0,0,0,1,1,1]
}
];

if(L>=5){

let nums=h.slice(-5);

for(let template of templates){

for(let dirs of DIRSETS[2]){

let values=[null,null];
let valid=true;

for(let i=0;i<5;i++){

let p=template.pat[i];

let t=exact(nums[i],dirs[p]);

if(values[p]===null){

values[p]=t;

}else if(values[p]!==t){

valid=false;
break;

}

}

if(!valid)continue;

if(values[0]===values[1])continue;

let target=values[template.pat[5]];

let expectedOffset=dirs[template.pat[5]];

let terms=template.pat.slice(0,5)
.map(p=>values[p]);

let physical=template.pat.slice(0,5)
.map(p=>dirs[p]);

add(
target,
9-Math.abs(expectedOffset)*0.5,
"ALT",
template.name+" - SEXTA CASA",
nums,
terms,
{
dir:physical,
strict:true,
sixth:true,
closing:6,
expectedOffset,
kind:"ALT6",
pattern:template.pat.map(p=>values[p])
}
);

}

}

}

/* INTERCALACAO CORRIGIDA */

/*
INTERVALO 2:

CASA 2 = A
CASA 4 = A
CASA 6 = TESTE A

INTERVALO 3:

CASA 3 = A
CASA 6 = A
CASA 9 = TESTE A

APENAS DUAS OCORRENCIAS ANTERIORES.

A TERCEIRA E O TESTE.

SEM MISTURAR REFERENCIAS.
*/

for(let step of [2,3]){

let closing=step*3;

let needed=closing-1;

if(L<needed)continue;

let nums=h.slice(-needed);

let first=step-1;

let second=step*2-1;

for(let d of D){

let t=exact(nums[first],d);

if(exact(nums[second],d)!==t){
continue;
}

let terms=nums.map((n,i)=>
i===first||i===second?t:null);

let dirs=nums.map((n,i)=>
i===first||i===second?d:null);

add(
t,
8-Math.abs(d)*0.5,
"ALT",
`INTERVALO ${step} - T${t} - TERCEIRA OCORRENCIA - CASA ${closing}`,
nums,
terms,
{
dir:dirs,
strict:true,
expectedOffset:d,
closing,
step,
kind:step===2?"PULO2":"PULO3",
occurrences:2
}
);

}

}

/* IDENTIFICACAO ANTECIPADA ABAB */

if(L>=4&&(selected==="AUTO"||selected==="ALT")){

let nums=h.slice(-4);

for(let dirs of DIRSETS[2]){

let a=exact(nums[0],dirs[0]);

let b=exact(nums[1],dirs[1]);

if(a===b)continue;

if(
exact(nums[2],dirs[0])===a&&
exact(nums[3],dirs[1])===b
){

forming.push({
m:"ALT",
desc:"ABAB - AGUARDANDO QUINTA CASA",
nums,
terms:[a,b,a,b],
dir:[dirs[0],dirs[1],dirs[0],dirs[1]],
t:b,
ref:[],
strict:true,
pending:true,
closing:6
});

}

}

}

/* MOTOR 3 - REPETICAO FISICA FIXA */

/*
DUAS OCORRENCIAS CONSECUTIVAS.

TESTE NA TERCEIRA.

SECO, -1, +1, -2, +2
SEPARADAMENTE.
*/

if(L>=2){

for(let d of D){

let t=exact(h[L-1],d);

if(exact(h[L-2],d)!==t)continue;

let nums=h.slice(-2);

add(
t,
7-Math.abs(d)*0.5,
"FIX",
`DUAS OCORRENCIAS DE T${t} - ${directionName(d)} - TESTE DA TERCEIRA`,
nums,
[t,t],
{
dir:[d,d],
strict:true,
expectedOffset:d,
closing:3,
kind:"FIX3"
}
);

}

}

/* MOTOR 4 - DUPLAS E BLOCOS */

for(let t=0;t<10;t++){

for(let size=2;size<=4;size++){

for(let b=0;b<10;b++){

if(b===t)continue;

let pat=[
...Array(size).fill(t),
...Array(size).fill(b),
...Array(size).fill(t)
];

if(L<pat.length)continue;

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

/* MOTOR 5 - QUEBRA E RETORNO */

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
`${a} T${t} / QUEBRA T${b} / ${c} T${t}`,
nums,
pat
);

}

}
}
}

}

/* MOTOR 6 - DIRECAO FISICA EXATA */

const paths=[
[-2,-1,0,1,2],
[2,1,0,-1,-2],
[-2,0,2,0,-2,0],
[2,0,-2,0,2,0],
[-2,2,-2,2,-2,2],
[2,-2,2,-2,2,-2],
[-1,1,-1,1,-1,1],
[1,-1,1,-1,1,-1],
[-1,0,1,0,-1,0],
[1,0,-1,0,1,0],
[-2,-1,0,1,2,1],
[2,1,0,-1,-2,-1]
];

for(let t=0;t<10;t++){

for(let path of paths){

let steps=path.length===6?[1]:[1,2,3];

for(let step of steps){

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

if(exact(n,path[j])!==t){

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
`DIRECAO ${path.map(signed).join(" > ")} / INTERVALO ${step}`,
nums,
nums.map(()=>t),
{
dir:dirs,
strict:true,
expectedOffset:path[len-1],
sixth:len===6,
closing:len
}
);

}

}

}

}

/* MOTOR 7 - HISTORICO */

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
shared(n,ref[i]));

let next=h[L-lag];

for(let t of TS[next]){

add(
t,
Math.min(count,10),
"HIS",
`${count} CORRESPONDENCIAS / ${lag} GIROS ATRAS / REFERENCIA ${next}`,
nums,
terms,
{ref}
);

}

}

/* MOTOR 8 - DESLOCAMENTO */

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

add(
mod(t+direction,10),
size+3,
"SEQ",
`${direction>0?"SUBIDA":"DESCIDA"} / BLOCO ${size}`,
nums,
pat
);

}

}

}

}

/* TENDENCIA INDIVIDUAL */

if(selected==="TRE"&&tr.top.length){

for(let i=0;i<tr.top.length;i++){

let r=tr.top[i];

add(
r.t,
i===0?6:4,
"TRE",
`${i+1} LUGAR NOS ULTIMOS 14 GIROS`,
tr.recent,
tr.recent.map(n=>has(n,r.t)?r.t:null)
);

}

}

/* CONSOLIDACAO */

let unique=range(10).map(()=>({}));

for(let s of signals){

let old=unique[s.t][s.m];

if(!old||s.w>old.w){

unique[s.t][s.m]=s;

}

}

let ranking=unique.map((m,t)=>{

let patterns=Object.values(m)
.sort((a,b)=>b.w-a.w);

let base=patterns.reduce(
(s,p)=>s+p.w,0);

let trendPosition=tr.top.findIndex(r=>r.t===t);

let bonus=0;

if(adjust&&base>0&&selected!=="TRE"){

if(trendPosition===0)bonus=2;

if(trendPosition===1)bonus=1;

}

return{
t,base,bonus,
score:base+bonus,
motors:patterns.length,
patterns,
trendPosition
};

}).sort((a,b)=>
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
forming,
ranking,
best:first.patterns,
tied:tied.map(r=>r.t),
trend:tr
};

}

/* GEOMETRIA DE 25 NUMEROS */

function build25(a){

if(a.target===null)return{
centers:[],
numbers:[],
groups:[]
};

let score=Array(37).fill(0);

for(let n=0;n<=36;n++){

if(n%10===a.target){

score[n]+=8;

}

for(let g of GEO[n]){

let r=a.ranking.find(x=>x.t===g.t);

score[n]+=(r?.score||0)*
(3-Math.abs(g.d))/3;

}

for(let s of a.best){

if(
s.strict&&
s.expectedOffset!==undefined&&
exact(n,s.expectedOffset)===s.t
){

score[n]+=s.w;

}

}

}

let bestScore=-Infinity;
let bestCenters=[];

for(let start=0;start<37;start++){

let order=range(37).map(i=>
W[mod(start+i,37)]);

let dp=range(38).map(()=>
Array(6).fill(-Infinity));

let choice=range(38).map(()=>
Array(6).fill(null));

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
(s,n)=>s+score[n]*0.25,0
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

if(p.take)centers.unshift(p.center);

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
GEO[n].map(x=>x.n));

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

/* CACHE */

let cache=new Map();

function evaluate(h,selected,adjust){

let key=selected+":"+adjust+":"+h.join(",");

if(cache.has(key))return cache.get(key);

let a=analyze(h,selected,adjust);

let g=build25(a);

let result={...a,...g};

if(cache.size>6000)cache.clear();

cache.set(key,result);

return result;

}

/* VALIDACAO EXATA */

function checkPattern(s,n){

if(
s.strict&&
s.expectedOffset!==undefined
){

return exact(n,s.expectedOffset)===s.t;

}

return has(n,s.t);

}

/* SIMULACAO CRONOLOGICA */

function simulate(h,selected,adjust){

let log=[];

let stats={
dry:[0,0],
one:[0,0],
two:[0,0],
g25:[0,0],
alt:[0,0],
alt6:[0,0],
pulo2:[0,0],
pulo3:[0,0],
fix:[0,0],
physical:[0,0],
match:[0,0],
outside:[0,0]
};

let byMotor={};

Object.keys(names).forEach(m=>{

byMotor[m]=[0,0];

});

let skipped=0;

function count(key,hit){

stats[key][hit?0:1]++;

}

function uniqueBest(candidates){

if(!candidates.length)return null;

let max=Math.max(...candidates.map(s=>s.w));

let best=candidates.filter(s=>
Math.abs(s.w-max)<0.000001);

let keys=[...new Set(best.map(s=>
s.t+":"+(s.expectedOffset??"ANY")))];

return keys.length===1?best[0]:null;

}

for(let i=14;i<h.length;i++){

let a=evaluate(
h.slice(0,i),
selected,
adjust
);

let n=h[i];

/* PLACARES INDEPENDENTES */

for(let m of Object.keys(names)){

let best=uniqueBest(
a.signals.filter(s=>s.m===m)
);

if(!best)continue;

let hit=checkPattern(best,n);

byMotor[m][hit?0:1]++;

}

/* PLACARES DOS FECHAMENTOS */

for(let [kind,key] of [
["ALT6","alt6"],
["PULO2","pulo2"],
["PULO3","pulo3"],
["FIX3","fix"]
]){

let best=uniqueBest(
a.signals.filter(s=>s.kind===kind)
);

if(best){

count(key,checkPattern(best,n));

}

}

if(a.target===null){

skipped++;
continue;

}

let t=a.target;

let dry=n%10===t;

let one=covered(n,t,1);

let two=covered(n,t,2);

let hit25=a.numbers.includes(n);

let match=a.trend.top.some(r=>r.t===t);

count("dry",dry);
count("one",one);
count("two",two);

if(a.numbers.length===25){

count("g25",hit25);

count(match?"match":"outside",hit25);

}

let alt=a.best.find(s=>s.m==="ALT");

let fix=a.best.find(s=>s.m==="FIX");

let physical=a.best.find(s=>s.m==="DIR");

let altHit=null;
let fixHit=null;
let physicalHit=null;

if(alt){

altHit=checkPattern(alt,n);

count("alt",altHit);

}

if(fix){

fixHit=checkPattern(fix,n);

}

if(physical){

physicalHit=checkPattern(physical,n);

count("physical",physicalHit);

}

log.push({
giro:i+1,
n,t,dry,one,two,hit25,
altHit,fixHit,physicalHit,
match,
trend:a.trend.top,
patterns:a.best,
centers:a.centers,
numbers:a.numbers,
groups:a.groups
});

}

return{
stats,byMotor,log,skipped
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

<b style="color:#38bdf8;font-size:18px">

VITORIA DINAMICA V3.4

</b>

<button id="close">X</button>

</div>

<details>

<summary>IMPORTAR HISTORICO</summary>

<textarea id="import"
style="width:100%;height:70px;background:#1e293b;color:white;box-sizing:border-box"
placeholder="Cole o historico"></textarea>

<button id="normal">NORMAL - ANTIGO PRIMEIRO</button>

<button id="reverse">INVERTIDO - RECENTE PRIMEIRO</button>

</details>

<div id="history"></div>

<div id="trend"></div>

<select id="mode" style="
width:100%;
padding:10px;
background:#1e293b;
color:white;
margin:8px 0">

<option value="AUTO">AUTOMATICO</option>

<option value="REP">REPETICAO</option>

<option value="ALT">ALTERNANCIAS E INTERCALACOES</option>

<option value="FIX">REPETICAO FISICA FIXA</option>

<option value="BLO">DUPLAS E BLOCOS</option>

<option value="RET">QUEBRA E RETORNO</option>

<option value="DIR">SUBIDA E DESCIDA</option>

<option value="HIS">HISTORICO</option>

<option value="SEQ">DESLOCAMENTO</option>

<option value="TRE">TENDENCIA 14 GIROS</option>

</select>

<label style="display:block;margin:8px 0">

<input type="checkbox" id="adjust" checked>

CRUZAR PADRAO COM TENDENCIA

</label>

<div id="current"></div>

<div id="keys" style="
display:grid;
grid-template-columns:repeat(7,1fr);
gap:4px;
margin:8px 0">
</div>

<div style="display:flex;gap:4px;flex-wrap:wrap">

<button id="undo">APAGAR ULTIMO</button>

<button id="copy">COPIAR</button>

<button id="clear">LIMPAR</button>

</div>

<div id="stats"></div>

<h3>LINHA DO TEMPO</h3>

<div id="timeline"></div>

<details>

<summary>PLACAR INDIVIDUAL DOS MOTORES</summary>

<div id="motorStats"></div>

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
font-weight:bold;
color:white">

${n}

</span>`;

}

function formation(s,result=null){

let cells=s.nums.map((n,i)=>{

let term=s.terms[i];

let arr=Array.isArray(term)?term:[term];

let valid=arr.filter(x=>
x!==null&&x!==undefined);

let bg=valid.length?
palette[valid[0]]:"#334155";

let ds=[...new Set(
valid.flatMap(t=>offsets(n,t))
)];

let physical=s.dir.length?
s.dir[i]:null;

return `<div style="
min-width:35px;
text-align:center">

${s.closing?`<small>${i+1} CASA</small>`:""}

${ball(n)}

<div style="
background:${bg};
font-size:11px;
padding:5px 1px;
border-radius:4px">

${valid.length?
valid.map(x=>"T"+x).join("/"):
"X"}

</div>

<div style="
font-size:10px;
color:#94a3b8;
margin-top:3px">

${physical!==null&&physical!==undefined?
directionName(physical):
s.strict?"-":
ds.map(signed).join("/")}

</div>

${s.ref.length?
`<div style="color:#fbbf24">${s.ref[i]}</div>`:
""}

</div>`;

}).join("");

if(s.closing&&!s.pending){

cells+=`

<div style="
min-width:40px;
text-align:center;
border:1px dashed #38bdf8;
border-radius:5px;
padding:2px">

<small>${s.closing} CASA</small>

<div style="
background:${result===null?
"#0369a1":
checkPattern(s,result)?
"#15803d":"#b91c1c"};
padding:8px;
margin:3px 0;
border-radius:4px">

${result===null?"?":result}

</div>

<b>T${s.t}</b>

<div style="font-size:10px">

${s.expectedOffset!==undefined?
directionName(s.expectedOffset):
"FECHAR"}

</div>

</div>

`;

}

let exactNumbers=s.strict&&
s.expectedOffset!==undefined?

W.filter(n=>
exact(n,s.expectedOffset)===s.t):

[];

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

Terminal: <b>T${s.t}</b>

${s.expectedOffset!==undefined?
" | "+directionName(s.expectedOffset):
""}

</div>

${exactNumbers.length?`

<div style="margin-top:5px">

<small>REFERENCIA FISICA EXATA</small>

<div>
${exactNumbers.map(n=>ball(n)).join("")}
</div>

</div>

`:""}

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

function stat(label,pair){

let [g,l]=pair;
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

function resultLine(label,hit){

if(hit===null)return "";

return `<div style="
display:flex;
justify-content:space-between;
margin:5px 0">

<span>${label}</span>

${resultText(hit)}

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

let base=simulate(H,mode,false);

let adjusted=simulate(H,mode,true);

$("history").innerHTML=`

<p><b>HISTORICO: ${H.length}</b></p>

<div>

${H.slice(-14).reverse()
.map(n=>ball(n)).join("")}

</div>

<small>Mais recente a esquerda</small>

`;

$("trend").innerHTML=`

<div style="
background:#172334;
border:1px solid #475569;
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

<b style="color:#7dd3fc;font-size:18px">

${i+1} - T${r.t}

</b>

<div style="
display:flex;
justify-content:space-between;
margin-top:6px">

<span>SECO: ${r.dry}/14</span>

<span>V1: ${r.one}/14</span>

<span>V2: ${r.two}/14</span>

</div>

<div style="
display:flex;
justify-content:space-between;
font-size:11px;
margin-top:6px">

${r.physical.map(p=>
`<span>${signed(p.d)}: ${p.count}</span>`
).join("")}

</div>

<small>

Indice ajustado: ${r.score.toFixed(2)}

</small>

</div>

`).join(""):

`<p>Aguardando 14 resultados: ${Math.min(H.length,14)}/14</p>`

}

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

PADRAO ATUAL

</b>

${a.target===null?

`<h3>SEM SELECAO UNICA</h3>

<small>

${a.signals.length?
"Formacoes concorrentes.":
"Aguardando formacao."}

</small>`:

`<h2 style="text-align:center;color:#7dd3fc">

TERMINAL T${a.target}

</h2>

<div style="
text-align:center;
color:${match?"#4ade80":"#fbbf24"};
margin:8px 0">

${!a.trend.top.length?
"TENDENCIA INDISPONIVEL":
match?
"COINCIDE COM A TENDENCIA":
"FORA DA TENDENCIA"}

</div>

<b>TERMINAL SECO</b>

<div style="text-align:center">

${W.filter(n=>n%10===a.target)
.map(n=>ball(n)).join("")}

</div>

<hr style="border-color:#334155">

<b>COBERTURA SIMULADA - 25 NUMEROS</b>

<div style="text-align:center;margin:8px 0">

${a.centers.map(n=>ball(n,true)).join("")}

</div>

<small>Cinco alvos destacados</small>

${groupView(a.groups)}

<div style="text-align:center;color:#7dd3fc">

${a.numbers.length} numeros distintos

</div>`

}

${a.target!==null?
a.best.slice(0,3).map(s=>formation(s)).join(""):
""}

${a.forming.length?`

<details>

<summary>FORMACOES EM DESENVOLVIMENTO</summary>

${a.forming.slice(0,10)
.map(s=>formation(s)).join("")}

</details>

`:""}

</div>

`;

$("stats").innerHTML=`

<h3>PLACAR DA SIMULACAO</h3>

${stat("ALTERNANCIA - SEXTA CASA",sim.stats.alt6)}

${stat("INTERVALO 2 - TERCEIRA OCORRENCIA",sim.stats.pulo2)}

${stat("INTERVALO 3 - TERCEIRA OCORRENCIA",sim.stats.pulo3)}

${stat("REPETICAO FISICA - TERCEIRA CASA",sim.stats.fix)}

${stat("DIRECAO FISICA EXATA",sim.stats.physical)}

${stat("TERMINAL SECO",sim.stats.dry)}

${stat("TERMINAL + 1 VIZINHO",sim.stats.one)}

${stat("TERMINAL + 2 VIZINHOS",sim.stats.two)}

${stat("COBERTURA 25 NUMEROS",sim.stats.g25)}

<details>

<summary>COMPARACAO DA TENDENCIA</summary>

${stat("SECO - SEM TENDENCIA",base.stats.dry)}

${stat("SECO - COM TENDENCIA",adjusted.stats.dry)}

${stat("25 NUMEROS - SEM TENDENCIA",base.stats.g25)}

${stat("25 NUMEROS - COM TENDENCIA",adjusted.stats.g25)}

${stat("25 NUMEROS - DENTRO DA TENDENCIA",sim.stats.match)}

${stat("25 NUMEROS - FORA DA TENDENCIA",sim.stats.outside)}

</details>

<small>

Giros sem selecao: ${sim.skipped}

<br>

Referencia aleatoria de 25 numeros: 67,57%.

</small>

`;

$("motorStats").innerHTML=
Object.keys(names).map(m=>
stat(names[m],sim.byMotor[m])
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
"SEM SELECAO UNICA":
`TERMINAL T${a.target}`}

</p>

<div>

Tendencia:

${a.trend.top.map(r=>"T"+r.t).join(" / ")||"AGUARDANDO"}

</div>

${a.target!==null?
a.best.slice(0,3).map(s=>formation(s)).join(""):
""}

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

<div>

Tendencia:

${r.trend.map(x=>"T"+x.t).join(" / ")}

</div>

<div style="
color:${r.match?"#4ade80":"#fbbf24"};
margin:4px 0">

${r.match?
"COINCIDIU COM A TENDENCIA":
"FORA DA TENDENCIA"}

</div>

${resultLine("ALTERNANCIA EXATA",r.altHit)}

${resultLine("REPETICAO FISICA",r.fixHit)}

${resultLine("DIRECAO EXATA",r.physicalHit)}

${resultLine("SECO",r.dry)}

${resultLine("1 VIZINHO",r.one)}

${resultLine("2 VIZINHOS",r.two)}

${resultLine("25 NUMEROS",r.hit25)}

${r.patterns.slice(0,1)
.map(s=>formation(s,r.n)).join("")}

<details>

<summary>VER FORMACAO COMPLETA</summary>

${r.patterns.slice(1)
.map(s=>formation(s,r.n)).join("")}

<div>

Alvos:

${r.centers.map(n=>ball(n,true)).join("")}

</div>

${groupView(r.groups)}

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

${r.base.toFixed(1)} + ${r.bonus}

</span>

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

$("normal").onclick=()=>
importHistory(false);

$("reverse").onclick=()=>
importHistory(true);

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

$("close").onclick=()=>
panel.remove();

render();

})();
