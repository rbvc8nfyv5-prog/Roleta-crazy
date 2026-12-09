javascript:(()=>{
"use strict";

const ID="vitoria-duplas-app";
const STORAGE="vitoria-duplas-v1";
const SIZE=8;

if(document.getElementById(ID)){
  document.getElementById(ID).remove();
  return;
}

const W=[
  0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,
  23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26
];

const RED=new Set([
  1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36
]);

const COVER=Array.from({length:10},(_,terminal)=>{
  const set=new Set();
  W.forEach((n,i)=>{
    if(n%10===terminal){
      [-1,0,1].forEach(k=>set.add(W[(i+k+37)%37]));
    }
  });
  return set;
});

const PAIRS=[];
for(let a=0;a<10;a++){
  for(let b=a+1;b<10;b++){
    PAIRS.push({
      pair:[a,b],
      cover:new Set([...COVER[a],...COVER[b]])
    });
  }
}

function best(numbers){
  if(!numbers.length)return null;

  const ranked=PAIRS.map(p=>({
    pair:p.pair.slice(),
    cover:p.cover,
    hits:numbers.filter(n=>p.cover.has(n)).length
  }));

  ranked.sort((a,b)=>
    b.hits-a.hits ||
    a.cover.size-b.cover.size ||
    a.pair[0]-b.pair[0] ||
    a.pair[1]-b.pair[1]
  );

  return {
    ...ranked[0],
    ties:ranked.filter(p=>p.hits===ranked[0].hits).length
  };
}

function covers(pair,n){
  return COVER[pair[0]].has(n)||COVER[pair[1]].has(n);
}

let rows=[];
let storageError=false;

try{
  const saved=JSON.parse(localStorage.getItem(STORAGE)||"[]");
  if(Array.isArray(saved)){
    rows=saved.filter(r=>
      r &&
      Number.isInteger(r.n) &&
      r.n>=0 && r.n<=36 &&
      (r.before===null || (
        Array.isArray(r.before) &&
        r.before.length===2 &&
        r.before.every(t=>Number.isInteger(t)&&t>=0&&t<=9) &&
        r.before[0]<r.before[1]
      ))
    ).map(r=>({
      n:r.n,
      before:r.before?r.before.slice():null,
      green:r.before?covers(r.before,r.n):null
    }));
  }
}catch(e){
  storageError=true;
}

const root=document.createElement("div");
root.id=ID;
root.attachShadow({mode:"open"});
document.documentElement.appendChild(root);

root.shadowRoot.innerHTML=`
<style>
:host{
  all:initial;
  position:fixed;
  inset:0;
  z-index:2147483647;
  display:block;
  background:#10101a;
  color:#f5f7ff;
  font-family:Arial,sans-serif;
  font-size:16px;
}
*{box-sizing:border-box}
button,textarea,select{font:inherit}
button{
  cursor:pointer;
  touch-action:manipulation;
  border:1px solid #414155;
  border-radius:10px;
  background:#252536;
  color:#fff;
  min-height:42px;
  padding:8px 12px;
}
button:active{filter:brightness(1.4)}
button:focus-visible,textarea:focus-visible,select:focus-visible{
  outline:3px solid #65e5c1;
}
.app{
  height:100%;
  max-width:800px;
  margin:auto;
  display:flex;
  flex-direction:column;
}
header{
  display:flex;
  justify-content:space-between;
  align-items:center;
  padding:12px;
}
h1{font-size:20px;margin:0}
.close{font-size:20px;min-width:42px}
.scroll{flex:1;overflow:auto;padding:0 12px 12px}
.tools{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}
details{margin-bottom:12px}
summary{cursor:pointer;padding:10px 0}
textarea{
  width:100%;
  min-height:90px;
  resize:vertical;
  background:#191925;
  color:#fff;
  border:1px solid #414155;
  border-radius:10px;
  padding:10px;
}
select{
  max-width:100%;
  background:#252536;
  color:#fff;
  padding:10px;
  border-radius:8px;
  border:1px solid #414155;
}
.import-controls{
  display:flex;
  gap:8px;
  flex-wrap:wrap;
  margin-top:8px;
}
.active{
  border:1px solid #65e5c1;
  background:#152a28;
  border-radius:12px;
  padding:12px;
  margin-bottom:10px;
}
.pair{
  font-size:34px;
  font-weight:bold;
  color:#a5ffb1;
  margin:5px 0;
}
.small{
  font-size:14px;
  color:#bfc1d2;
  line-height:1.4;
}
.stats{margin:10px 0;font-size:14px;color:#d6d8e5}
.block{
  background:#1a1a29;
  border:1px solid #45455a;
  border-radius:12px;
  padding:10px;
  margin-bottom:10px;
}
.block.open{border-color:#65e5c1}
.block-head{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:8px;
  flex-wrap:wrap;
  margin-bottom:10px;
}
.block-pair{
  color:#d7ff79;
  font-weight:bold;
  font-size:21px;
}
.numbers{
  display:grid;
  grid-template-columns:repeat(8,minmax(0,1fr));
  gap:4px;
}
.cell{
  min-width:0;
  border:1px solid #55556b;
  border-radius:7px;
  padding:7px 1px;
  text-align:center;
}
.cell.g{border:2px solid #75f169}
.cell.l{border:2px solid #ffb54c}
.num{font-size:22px;font-weight:bold}
.red{color:#ff656a}
.black{color:#f7f7ff}
.zero{color:#4fdfa1}
.mark{font-size:13px;margin-top:4px;color:#bfc1d2}
.g .mark{color:#75f169}
.l .mark{color:#ffb54c}
.empty{opacity:.3}
.before{
  margin-top:8px;
  font-size:13px;
  color:#bfc1d2;
  line-height:1.4;
  overflow-wrap:anywhere;
}
.keyboard{
  padding:10px 12px max(10px,env(safe-area-inset-bottom));
  background:#151520;
  border-top:1px solid #39394d;
}
.keys{display:grid;grid-template-columns:repeat(6,1fr);gap:5px}
.key{
  min-height:38px;
  padding:5px;
  border-radius:7px;
  font-size:19px;
  font-weight:bold;
}
.key.red{background:#432028}
.key.black{background:#292936}
.key.zero{
  grid-column:1/-1;
  background:#154535;
  color:#9bffd0;
}
#message{
  color:#ffcf81;
  font-size:14px;
  min-height:18px;
  margin-bottom:8px;
}
@media(max-width:380px){
  .num{font-size:19px}
  .numbers{gap:3px}
}
@media(max-height:650px){
  .key{min-height:30px;font-size:17px}
  header{padding:7px 12px}
  .keyboard{padding-top:6px}
}
</style>

<div class="app">
  <header>
    <h1>Vitória Duplas · 8</h1>
    <button class="close" id="close" aria-label="Fechar">×</button>
  </header>

  <div class="scroll">
    <div class="tools">
      <button id="undo">Apagar último</button>
      <button id="clear">Limpar</button>
    </div>

    <details>
      <summary>Importar histórico</summary>
      <textarea id="history"
        placeholder="Cole somente os números de 0 a 36"></textarea>
      <div class="import-controls">
        <select id="order">
          <option value="newest">Mais recente primeiro</option>
          <option value="oldest">Mais antigo primeiro</option>
        </select>
        <button id="import">Importar</button>
      </div>
      <p class="small">
        A importação substitui o histórico.
        Os blocos de 8 começam pelo número mais antigo.
      </p>
    </details>

    <div id="message" role="status" aria-live="polite"></div>
    <div id="active" class="active"></div>
    <div id="stats" class="stats"></div>
    <div id="blocks"></div>

    <p class="small">
      G/L usa a dupla mostrada antes da inserção e permanece
      registrado. O ajuste do bloco usa os números já recebidos.
    </p>
  </div>

  <div class="keyboard">
    <div class="keys" id="keys"></div>
  </div>
</div>
`;

const $=id=>root.shadowRoot.getElementById(id);

function color(n){
  return n===0?"zero":RED.has(n)?"red":"black";
}

function message(text){
  $("message").textContent=text;
}

function save(){
  try{
    localStorage.setItem(STORAGE,JSON.stringify(rows));
    storageError=false;
  }catch(e){
    storageError=true;
  }
}

function current(){
  if(!rows.length)return null;
  const start=Math.floor((rows.length-1)/SIZE)*SIZE;
  return best(rows.slice(start).map(r=>r.n));
}

function add(n){
  const previous=current();
  const pair=previous?previous.pair.slice():null;

  rows.push({
    n,
    before:pair,
    green:pair?covers(pair,n):null
  });

  message("");
  save();
  render();
}

function render(){
  const active=current();
  const remainder=rows.length%SIZE;

  $("active").innerHTML=active?`
    <div class="small">Dupla para conferir a próxima inserção</div>
    <div class="pair">${active.pair.join(" + ")}</div>
    <div class="small">
      ${remainder
        ?`Bloco aberto: ${remainder}/8. A dupla pode mudar.`
        :"Bloco fechado: 8/8. Esta dupla vale até a próxima inserção."}
    </div>
  `:`
    <div class="small">Insira o primeiro número</div>
    <div class="pair">— + —</div>
    <div class="small">
      Blocos de 8 · dois terminais · 1 vizinho por lado
    </div>
  `;

  const evaluated=rows.filter(r=>r.before!==null);
  const greens=evaluated.filter(r=>r.green).length;
  const losses=evaluated.length-greens;

  $("stats").textContent=
    `${rows.length} números · `+
    `${Math.floor(rows.length/SIZE)} blocos completos · `+
    `Inserções conferidas: ${greens} G / ${losses} L`;

  const cards=[];

  for(let start=0;start<rows.length;start+=SIZE){
    const part=rows.slice(start,start+SIZE);
    const fitted=best(part.map(r=>r.n));
    const blockId=Math.floor(start/SIZE)+1;
    const open=part.length<SIZE;

    const cells=part.slice().reverse().map(r=>{
      const cls=r.before===null?"":r.green?"g":"l";
      const mark=r.before===null?"—":r.green?"G":"L";
      const title=r.before
        ?`Dupla anterior: ${r.before.join(" + ")}`
        :"Sem dupla anterior: importado ou primeiro número";

      return `
        <div class="cell ${cls}" title="${title}">
          <div class="num ${color(r.n)}">${r.n}</div>
          <div class="mark">${mark}</div>
        </div>`;
    });

    while(cells.length<SIZE){
      cells.push(`
        <div class="cell empty">
          <div class="num">—</div>
          <div class="mark">—</div>
        </div>`);
    }

    const previous=part.slice().reverse().map(r=>
      r.before?r.before.join("+"):"—"
    );

    cards.push(`
      <section class="block ${open?"open":""}">
        <div class="block-head">
          <strong>
            B${blockId} · ${open?`${part.length}/8`:"fechado"}
          </strong>
          <span class="block-pair">
            ${fitted.pair.join(" + ")}${fitted.ties>1?" *":""}
          </span>
          <span class="small">
            Ajuste: ${fitted.hits}/${part.length}
          </span>
        </div>

        <div class="numbers">${cells.join("")}</div>

        <div class="before">
          Duplas anteriores, na mesma ordem dos números:<br>
          ${previous.join(" · ")}
        </div>

        ${fitted.ties>1?`
          <div class="small">
            * Empate: menor cobertura; depois ordem numérica.
          </div>`:""}
      </section>`);
  }

  $("blocks").innerHTML=cards.reverse().join("")||
    '<p class="small">O histórico aparecerá aqui.</p>';

  if(storageError){
    message("O navegador não permitiu salvar. Mantenha este quadro aberto.");
  }
}

$("keys").innerHTML=Array.from({length:37},(_,n)=>
  `<button class="key ${color(n)}" data-n="${n}">${n}</button>`
).join("");

$("keys").addEventListener("click",event=>{
  const key=event.target.closest("button[data-n]");
  if(key)add(Number(key.dataset.n));
});

$("undo").addEventListener("click",()=>{
  if(!rows.length)return;
  rows.pop();
  message("");
  save();
  render();
});

$("clear").addEventListener("click",()=>{
  if(!rows.length)return;
  if(!confirm("Apagar todo o histórico do Vitória Duplas?"))return;
  rows=[];
  message("");
  save();
  render();
});

$("import").addEventListener("click",()=>{
  const input=$("history").value.trim();

  if(!input){
    message("Cole o histórico primeiro.");
    return;
  }

  const tokens=input.split(/[\s,;|]+/).filter(Boolean);

  if(tokens.some(t=>!/^\d{1,2}$/.test(t)||Number(t)>36)){
    message("Use somente números de 0 a 36, separados por espaço ou vírgula.");
    return;
  }

  if(rows.length&&!confirm("Substituir o histórico atual pela importação?")){
    return;
  }

  let numbers=tokens.map(Number);
  if($("order").value==="newest")numbers.reverse();

  rows=numbers.map(n=>({
    n,
    before:null,
    green:null
  }));

  message("");
  save();
  render();
  if(!storageError)message(`${rows.length} números importados.`);
  $("history").value="";
});

$("close").addEventListener("click",()=>root.remove());

render();
})();
