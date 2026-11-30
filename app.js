
javascript:(()=>{
const ID="VITORIA_DINAMICA_V2";
if(document.getElementById(ID)){
document.getElementById(ID).remove();
return;
}

const W=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

const T=Array.from({length:37},(_,n)=>{
let i=W.indexOf(n);
return [...new Set([
W[(i+36)%37]%10,
n%10,
W[(i+1)%37]%10
])];
});

const has=(n,t)=>T[n].includes(t);
const shared=(a,b)=>T[a].filter(t=>has(b,t));
const coverage=t=>W.filter(n=>has(n,t));

const names={
REP:"REPETICAO",
ALT:"ALTERNANCIA",
BLO:"DUPLAS E BLOCOS",
RET:"QUEBRA E RETORNO",
HIS:"REPETICAO HISTORICA"
};

let H=[];
let mode="AUTO";

try{
H=JSON.parse(
localStorage.getItem(ID)||
localStorage.getItem("VITORIA_DINAMICA")||
"[]"
);
}catch(e){}

if(!Array.isArray(H))H=[];
H=H.filter(n=>Number.isInteger(n)&&n>=0&&n<=36);

function analyze(h,selected="AUTO"){

let L=h.length;
let signals=[];

function add(t,w,m,desc,nums,terms,ref=[]){
if(selected!=="AUTO"&&selected!==m)return;
signals.push({t,w,m,desc,nums,terms,ref});
}

if(L<8)return{
target:null,signals,ranking:[],best:[]
};

for(let t=0;t<10;t++){

/* MOTOR 1: REPETICAO */

let run=0;

for(let j=L-1;j>=0&&has(h[j],t);j--){
run++;
}

if(run>=3){
let nums=h.slice(-Math.min(run,14));
add(t,Math.min(run,6),"REP",
`${run} ocorrencias de T${t}`,
nums,nums.map(()=>t));
}

/* MOTOR 2: ALTERNANCIA */

for(let step=2;step<=3;step++){

let pos=L-step;
let positions=[];

while(pos>=Math.max(0,L-14)&&has(h[pos],t)){
positions.unshift(pos);
pos-=step;
}

if(positions.length>=3){

let start=positions[0];
let nums=h.slice(start);
let terms=nums.map((n,j)=>
positions.includes(start+j)?t:null
);

add(t,positions.length+1,"ALT",
`T${t} a cada ${step} casas`,
nums,terms);

}

}

/* MOTOR 3: BLOCOS */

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

if(pat.every((x,j)=>has(nums[j],x))){

add(b,size+2,"BLO",
`T${t} / T${b} / T${t}`,
nums,pat);

}

}

if(L>=size*4){

let nums=h.slice(-size*4);

let block=(start,x)=>
nums.slice(start,start+size)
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

add(t,size+3,"BLO",
`T${t} / T${b} / T${t} / T${c}`,
nums,pat);

}

}

}

}

}

}

/* MOTOR 4: QUEBRA E RETORNO */

for(let a=2;a<=5;a++){
for(let c=2;c<=5;c++){
for(let gap=1;gap<=2;gap++){

let total=a+c+gap;

if(L<total)continue;

let nums=h.slice(-total);
let left=nums.slice(0,a);
let mid=nums.slice(a,a+gap);
let right=nums.slice(a+gap);

if(!left.every(n=>has(n,t)))continue;
if(!right.every(n=>has(n,t)))continue;
if(!mid.every(n=>!has(n,t)))continue;

let opts=T[mid[0]].filter(
x=>mid.every(n=>has(n,x))
);

for(let x of opts){

let pat=[
...Array(a).fill(t),
...Array(gap).fill(x),
...Array(c).fill(t)
];

add(x,Math.min(a,c)+1,"RET",
`${a} T${t} / quebra T${x} / ${c} T${t}`,
nums,pat);

}

}
}
}

}

/* MOTOR 5: REPETICAO HISTORICA */

for(let lag=8;lag<=14;lag++){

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

if(count<5)continue;

let nums=h.slice(L-count);
let ref=h.slice(L-count-lag,L-lag);

let terms=nums.map((n,j)=>
shared(n,ref[j])
);

let next=h[L-lag];

for(let t of T[next]){

add(t,count,"HIS",
`${count} correspondencias, ${lag} giros atras`,
nums,terms,ref);

}

}

/* CONSOLIDACAO */

let unique=Array.from({length:10},()=>({}));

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

})).sort((a,b)=>
b.score-a.score||
b.motors-a.motors||
a.t-b.t
);

let first=ranking[0];
let second=ranking[1];

let minMotors=selected==="AUTO"?2:1;
let minScore=selected==="AUTO"?6:3;

let target=null;

if(
first.motors>=minMotors&&
first.score>=minScore&&
first.score>second.score
){
target=first.t;
}

return{
target,
signals,
ranking,
best:first.patterns.sort((a,b)=>b.w-a.w)
};

}

/* SIMULACAO */

function simulate(h,selected){

let log=[];
let green=0;
let loss=0;
let expected=0;

for(let i=14;i<h.length;i++){

let a=analyze(h.slice(0,i),selected);

if(a.target===null)continue;

let t=a.target;
let n=h[i];
let hit=has(n,t);

if(hit)green++;
else loss++;

expected+=coverage(t).length/37;

log.push({
giro:i+1,
t,n,hit,
patterns:a.best,
score:a.ranking[0].score
});

}

return{green,loss,log,expected};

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
color:#fff;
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
justify-content:space-between;
align-items:center">
<b style="font-size:18px;color:#38bdf8">
VITORIA DINAMICA V2
</b>
<button id="close">X</button>
</div>

<details style="margin:8px 0">
<summary>IMPORTAR HISTORICO</summary>

<textarea id="import"
style="width:100%;height:65px;background:#1e293b;color:white;box-sizing:border-box"
placeholder="Cole os numeros"></textarea>

<button id="normal">NORMAL</button>
<button id="reverse">INVERTIDO</button>
</details>

<div id="history"></div>

<div style="margin:8px 0">
<b>SELECAO DO MOTOR</b>

<select id="mode" style="
width:100%;
padding:9px;
background:#1e293b;
color:white;
margin-top:5px">

<option value="AUTO">AUTOMATICO</option>
<option value="REP">REPETICAO</option>
<option value="ALT">ALTERNANCIA</option>
<option value="BLO">DUPLAS E BLOCOS</option>
<option value="RET">QUEBRA E RETORNO</option>
<option value="HIS">REPETICAO HISTORICA</option>

</select>
</div>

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
<summary>RANKING DOS TERMINAIS</summary>
<div id="rank"></div>
</details>

<details>
<summary>DETALHES DOS MOTORES</summary>
<div id="patterns"></div>
</details>

`;

const $=s=>panel.querySelector("#"+s);

const red=new Set([
1,3,5,7,9,12,14,16,18,19,
21,23,25,27,30,32,34,36
]);

const color=n=>n===0?
"#15803d":
red.has(n)?"#b91c1c":"#273449";

const palette=[
"#15803d","#2563eb","#7c3aed",
"#b45309","#be185d","#0891b2",
"#475569","#4d7c0f","#9333ea",
"#b91c1c"
];

function ball(n){
return `<span style="
display:inline-flex;
align-items:center;
justify-content:center;
width:27px;height:28px;
margin:2px;
background:${color(n)};
border-radius:4px;
font-weight:bold;color:white">
${n}</span>`;
}

function formation(s){

let cells=s.nums.map((n,i)=>{

let term=s.terms[i];
let arr=Array.isArray(term)?term:[term];
let valid=arr.filter(x=>x!==null);
let bg=valid.length?palette[valid[0]]:"#334155";

return `<div style="
min-width:30px;
text-align:center">

<div style="
background:${color(n)};
padding:7px 3px;
border-radius:4px">
${n}
</div>

<div style="
background:${bg};
font-size:10px;
padding:5px 1px;
margin-top:3px;
border-radius:3px">
${valid.length?valid.map(x=>"T"+x).join("/"):"-"}
</div>

${s.ref.length?`
<div style="font-size:10px;color:#94a3b8;margin-top:4px">
${s.ref[i]}
</div>`:""}

</div>`;

}).join("");

return `<div style="
background:#1e293b;
padding:8px;
margin:5px 0;
border-radius:7px">

<b style="color:#7dd3fc">${names[s.m]}</b>
<div style="margin:4px 0">${s.desc}</div>

<div style="
display:flex;
gap:3px;
overflow-x:auto;
padding:4px 0">
${cells}
</div>

${s.ref.length?
'<small>Ultima linha: numeros da referencia anterior</small>':
''}

<div style="margin-top:5px">
Hipotese: <b>T${s.t}</b>
</div>

</div>`;

}

function save(){
try{
localStorage.setItem(ID,JSON.stringify(H));
}catch(e){}
}

function render(){

save();

let a=analyze(H,mode);
let sim=simulate(H,mode);

$("history").innerHTML=`
<div style="margin:8px 0">
<b>HISTORICO: ${H.length}</b>
<div>${H.slice(-14).reverse().map(ball).join("")}</div>
<small>Mais recente a esquerda</small>
</div>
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

`<h3>AGUARDANDO CONFLUENCIA</h3>
<small>Nenhum terminal selecionado pelo criterio atual.</small>`

:

`<h2 style="
text-align:center;
margin:8px 0;
color:#7dd3fc">
TERMINAL T${a.target}
</h2>

<div style="text-align:center">
${coverage(a.target).map(ball).join("")}
</div>

<small>
${coverage(a.target).length} numeros na cobertura simulada
</small>`

}

${a.best.slice(0,2).map(formation).join("")}

</div>

`;

let total=sim.green+sim.loss;
let rate=total?100*sim.green/total:0;

$("stats").innerHTML=`

<h3>PLACAR DA SIMULACAO</h3>

<div style="
display:flex;
justify-content:space-around;
background:#1e293b;
padding:10px;
border-radius:8px">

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

<small style="color:#94a3b8">
Acertos esperados ao acaso:
${sim.expected.toFixed(1)}
</small>

`;

let pending=`

<div style="
border:1px solid #38bdf8;
padding:8px;
border-radius:8px;
margin-bottom:8px">

<b style="color:#38bdf8">
GIRO ${H.length+1} - ATUAL
</b>

<div style="margin:5px 0">

${a.target===null?
"SEM INDICACAO":
`T${a.target} - AGUARDANDO RESULTADO`}

</div>

${a.best.slice(0,2).map(formation).join("")}

</div>

`;

$("timeline").innerHTML=pending+

sim.log.slice(-30).reverse().map(r=>`

<div style="
background:#1e293b;
padding:8px;
margin:6px 0;
border-radius:7px;
border-left:4px solid ${r.hit?"#22c55e":"#ef4444"}">

<div style="
display:flex;
justify-content:space-between">

<b>GIRO ${r.giro}</b>

<b style="color:${r.hit?"#4ade80":"#f87171"}">
${r.hit?"GREEN":"LOSS"}
</b>

</div>

<div style="margin:6px 0">
Terminal T${r.t} | Saiu ${r.n}
</div>

<b style="color:#7dd3fc">
${r.patterns.map(s=>names[s.m]).join(" + ")}
</b>

<details style="margin-top:5px">
<summary>VER FORMACAO DESTE GIRO</summary>
${r.patterns.map(formation).join("")}
</details>

</div>

`).join("");

$("rank").innerHTML=a.ranking.map(r=>`

<div style="
display:flex;
gap:5px;
align-items:center;
margin:5px 0">

<b>T${r.t}</b>

<div style="flex:1;background:#334155;height:15px">
<div style="
height:15px;
background:#0284c7;
width:${100*r.score/Math.max(1,a.ranking[0].score)}%">
</div>
</div>

<span>${r.score} pts / ${r.motors} M</span>

</div>

`).join("");

$("patterns").innerHTML=a.signals
.slice()
.sort((x,y)=>y.w-x.w)
.map(formation).join("");

}

for(let n=0;n<=36;n++){

let b=document.createElement("button");
b.textContent=n;

b.style.cssText=`
background:${color(n)};
color:white;
height:35px;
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
.filter(n=>Number.isInteger(n)&&n>=0&&n<=36);

if(reverse)nums.reverse();

if(!nums.length)return;

H=nums;
$("import").value="";
render();

}

$("normal").onclick=()=>importHistory(false);
$("reverse").onclick=()=>importHistory(true);

$("mode").onchange=()=>{
mode=$("mode").value;
render();
};

$("undo").onclick=()=>{
H.pop();
render();
};

$("clear").onclick=()=>{
if(confirm("Limpar historico?")){
H=[];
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
