
javascript:(()=>{
const ID="vitoriaAlternancia14";
if(document.getElementById(ID)){
document.getElementById(ID).remove();
return;
}

const W=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

let H=[];
let newest=true;

function neighbors(n){
let i=W.indexOf(n);
return [W[(i+36)%37],n,W[(i+1)%37]];
}

function terminals(n){
return [...new Set(neighbors(n).map(x=>x%10))];
}

function coverage(t){
let s=new Set();
W.filter(n=>n%10===t).forEach(n=>{
neighbors(n).forEach(x=>s.add(x));
});
return [...s].sort((a,b)=>a-b);
}

function formations(block){
let out=[];
for(let step=1;step<=3;step++){
for(let i=0;i+2*step<block.length;i++){

let j=i+step;
let k=i+2*step;
let end=i+3*step;

let A=terminals(block[i]).filter(t=>
terminals(block[k]).includes(t));

let B=terminals(block[j]);

for(let a of A){
for(let b of B){
if(a===b)continue;

let target=end<block.length?
block[end]:null;

let direct=target!==null&&target%10===b;

let green=target!==null&&
terminals(target).includes(b);

out.push({
step,a,b,
positions:[i,j,k,end],
numbers:[block[i],block[j],block[k]],
target,direct,
status:target===null?
"PENDENTE":green?"GREEN":"LOSS",
strength:
Number(block[i]%10===a)+
Number(block[j]%10===b)+
Number(block[k]%10===a)
});
}
}
}
}
return out;
}

function historical(block){
let all=formations(block);
let greens=all.filter(x=>x.status==="GREEN");

greens.sort((a,b)=>
Number(b.direct)-Number(a.direct)||
b.strength-a.strength||
a.step-b.step||
a.positions[3]-b.positions[3]);

return greens[0]||null;
}

function chronological(block){
let all=formations(block);

all.sort((a,b)=>
a.positions[2]-b.positions[2]||
b.strength-a.strength||
a.step-b.step||
a.b-b.b||
a.a-b.a);

return all[0]||null;
}

let panel=document.createElement("div");
panel.id=ID;

panel.style.cssText=`
position:fixed;inset:0;z-index:2147483647;
background:#080e19;color:#fff;
font:14px Arial,sans-serif;
overflow:auto;padding:14px;
box-sizing:border-box;
`;

panel.innerHTML=`
<style>
#${ID} *{box-sizing:border-box}
#${ID} button{
background:#25344a;color:white;
border:1px solid #41516a;
border-radius:8px;padding:10px;
cursor:pointer;font-weight:bold;
}
#${ID} textarea,#${ID} input{
background:#111b2b;color:white;
border:1px solid #41516a;
border-radius:8px;padding:10px;
}
#${ID} .line{
background:#111b2b;
border:1px solid #28374d;
border-radius:12px;
padding:12px;margin:10px 0;
}
#${ID} .cells{
display:grid;
grid-template-columns:repeat(14,minmax(0,1fr));
gap:3px;margin:12px 0;
}
#${ID} .cell{
min-height:42px;
display:flex;align-items:center;
justify-content:center;
flex-direction:column;
background:#25344a;
border-radius:5px;
font-size:13px;font-weight:bold;
}
#${ID} .small{
font-size:10px;color:#b5c5d8;
}
#${ID} .green{color:#4ade80}
#${ID} .red{color:#fb7185}
#${ID} .yellow{color:#facc15}
</style>

<div style="display:flex;justify-content:space-between;align-items:center">
<h2 style="color:#4ade80">
VITÓRIA ALTERNÂNCIA 14
</h2>
<button id="vaClose">X</button>
</div>

<div style="color:#94a3b8;margin-bottom:10px">
TERMINAIS • VIZINHOS • BLOCOS DE 14
</div>

<textarea id="vaHistory"
style="width:100%;height:100px"
placeholder="Cole o histórico completo aqui"></textarea>

<div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0">
<button id="vaOrder">
MAIS RECENTE PRIMEIRO
</button>
<button id="vaImport">IMPORTAR</button>
<button id="vaReverse">INVERTER</button>
<button id="vaCopy">COPIAR</button>
</div>

<div style="display:flex;gap:6px;margin:12px 0">
<input id="vaNumber" type="number"
min="0" max="36"
placeholder="0–36"
style="width:90px">
<button id="vaAdd">INSERIR</button>
<button id="vaUndo">APAGAR ÚLTIMO</button>
</div>

<div style="display:flex;gap:8px">
<button id="vaHistorical">
BUSCA HISTÓRICA
</button>
<button id="vaLive">
ACOMPANHAMENTO
</button>
</div>

<div id="vaSummary"
style="margin:15px 0"></div>

<div id="vaCurrent"></div>
<div id="vaLines"></div>
`;

document.body.appendChild(panel);

const $=id=>panel.querySelector("#"+id);

let mode="historical";

function parse(text){
return (text.match(/\d+/g)||[])
.map(Number)
.filter(n=>Number.isInteger(n)&&n>=0&&n<=36);
}

function render(){

let blocks=[];
for(let i=0;i<H.length;i+=14){
blocks.push(H.slice(i,i+14));
}

let G=0,L=0,P=0,N=0;
let html="";

blocks.forEach((block,index)=>{

let selected=mode==="historical"?
historical(block):
chronological(block);

let status=selected?
selected.status:"SEM FECHAMENTO";

if(status==="GREEN")G++;
else if(status==="LOSS")L++;
else if(status==="PENDENTE")P++;
else N++;

let color=status==="GREEN"?
"#4ade80":status==="LOSS"?
"#fb7185":"#facc15";

let cells="";

for(let i=0;i<14;i++){

let n=block[i];
let bg="#25344a";
let label="";

if(selected){
let p=selected.positions.indexOf(i);

if(p===0||p===2){
bg="#1d4ed8";
label="T"+selected.a;
}

if(p===1){
bg="#a16207";
label="T"+selected.b;
}

if(p===3){
bg=selected.status==="GREEN"?
"#15803d":
selected.status==="LOSS"?
"#b91c1c":"#a16207";

label="T"+selected.b;
}
}

cells+=`
<div class="cell"
style="background:${bg};
opacity:${n===undefined?0.35:1}">
${n===undefined?"–":n}
<span class="small">${label}</span>
</div>`;
}

let details="";

if(selected){
details=`
<div style="margin-top:8px">
ALTERNÂNCIA:
<b style="color:#60a5fa">
T${selected.a}
</b> →
<b style="color:#facc15">
T${selected.b}
</b> →
<b style="color:#60a5fa">
T${selected.a}
</b> →
<b style="color:#4ade80">
T${selected.b}
</b>
</div>

<div style="margin-top:8px">
FORMAÇÃO:
${selected.numbers.join(" → ")}
</div>

<div style="margin-top:8px">
INTERVALO:
<b>${selected.step} EM ${selected.step}</b>
</div>

<div style="margin-top:8px">
TERMINAL INDICADO:
<b style="color:#4ade80;font-size:22px">
${selected.b}
</b>
</div>

<div style="margin-top:8px">
CASA DO FECHAMENTO:
${selected.positions[3]+1}
</div>

<div style="margin-top:8px">
SAIU:
<b>${selected.target===null?
"AGUARDANDO":selected.target}</b>
</div>

<div style="margin-top:8px">
${selected.status==="GREEN"?
selected.direct?
"GREEN SECO":"GREEN VIZINHO":
selected.status}
</div>

<div style="margin-top:8px;color:#94a3b8">
COBERTURA:
${coverage(selected.b).join(" ")}
</div>
`;
}

html=`
<div class="line">
<div style="display:flex;
justify-content:space-between">
<b>LINHA ${index+1} — ${block.length}/14</b>
<b style="color:${color}">${status}</b>
</div>
<div class="cells">${cells}</div>
${details}
</div>`+html;

});

let total=G+L;

$("vaSummary").innerHTML=`
<div class="line">
<b>${mode==="historical"?
"BUSCA RETROSPECTIVA":
"ACOMPANHAMENTO CRONOLÓGICO"}</b>

<div style="display:grid;
grid-template-columns:repeat(3,1fr);
gap:10px;margin:15px 0">

<div>
<span class="small">GREEN</span>
<h2 class="green">${G}</h2>
</div>

<div>
<span class="small">LOSS</span>
<h2 class="red">${L}</h2>
</div>

<div>
<span class="small">PENDENTES</span>
<h2 class="yellow">${P}</h2>
</div>
</div>

TOTAL DE NÚMEROS: ${H.length}<br>
TOTAL DE LINHAS: ${blocks.length}<br>
LINHAS SEM FECHAMENTO: ${N}<br>

${mode==="live"?
"ASSERTIVIDADE: "+
(total?(G/total*100).toFixed(2):"0")+"%":
"Linhas com GREEN encontrado: "+
G+"/"+blocks.length}

<div style="color:#94a3b8;margin-top:10px">
${mode==="historical"?
"Busca retrospectiva: seleciona formações que já fecharam. Não representa previsão.":
"Primeira formação escolhida antes do resultado, sem substituição posterior."}
</div>
</div>`;

$("vaLines").innerHTML=html;

let last=blocks[blocks.length-1];

if(last){
let signal=chronological(last);

$("vaCurrent").innerHTML=`
<div class="line">
<b style="color:#60a5fa">
LINHA ATUAL — ${last.length}/14
</b>

<div style="margin-top:10px">
${last.join(" → ")}
</div>

${signal&&signal.status==="PENDENTE"&&
signal.positions[3]<14?
`<h2 style="color:#facc15">
TERMINAL ${signal.b}
</h2>
AGUARDAR CASA ${signal.positions[3]+1}
<br>INTERVALO ${signal.step}
<br>COBERTURA: ${coverage(signal.b).join(" ")}`:
`<div style="margin-top:10px">
${signal&&signal.status!=="PENDENTE"?
"CICLO ENCERRADO":
"AGUARDANDO FORMAÇÃO VÁLIDA"}
</div>`}
</div>`;
}else{
$("vaCurrent").innerHTML="";
}
}

$("vaClose").onclick=()=>panel.remove();

$("vaOrder").onclick=()=>{
newest=!newest;
$("vaOrder").textContent=newest?
"MAIS RECENTE PRIMEIRO":
"MAIS ANTIGO PRIMEIRO";
};

$("vaImport").onclick=()=>{
H=parse($("vaHistory").value);
if(newest)H.reverse();
render();
};

$("vaReverse").onclick=()=>{
H.reverse();
render();
};

$("vaCopy").onclick=()=>{
let text=H.slice().reverse().join(" ");
$("vaHistory").value=text;
$("vaHistory").select();

if(navigator.clipboard){
navigator.clipboard.writeText(text)
.catch(()=>document.execCommand("copy"));
}else{
document.execCommand("copy");
}
};

$("vaAdd").onclick=()=>{
let raw=$("vaNumber").value;
let n=Number(raw);

if(raw===""||!Number.isInteger(n)||
n<0||n>36)return;

H.push(n);
$("vaNumber").value="";
render();
};

$("vaNumber").onkeydown=e=>{
if(e.key==="Enter")$("vaAdd").click();
};

$("vaUndo").onclick=()=>{
H.pop();
render();
};

$("vaHistorical").onclick=()=>{
mode="historical";
render();
};

$("vaLive").onclick=()=>{
mode="live";
render();
};

render();
})();
