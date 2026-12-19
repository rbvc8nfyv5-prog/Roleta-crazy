javascript:(()=>{
"use strict";

const ID="vitoria-duplas-app";
const KEY="vitoria-duplas-v1";
const SIZE=8;

const existing=document.getElementById(ID);
if(existing){
  existing.remove();
  return;
}

const W=[
  0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,
  23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26
];

const RED=new Set([
  1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36
]);

const COVER=Array.from({length:10},(_,t)=>{
  const s=new Set();
  W.forEach((n,i)=>{
    if(n%10===t){
      [-1,0,1].forEach(k=>s.add(W[(i+k+37)%37]));
    }
  });
  return s;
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

function covered(pair,n){
  return COVER[pair[0]].has(n)||COVER[pair[1]].has(n);
}

function secondary(history){
  const window=history.slice(-8);
  const n=history[history.length-1];

  const lows=window.filter(x=>x>=1&&x<=18).length;
  const highs=window.filter(x=>x>=19&&x<=36).length;

  const trend=lows>highs?"baixo":highs>lows?"alto":"empate";

  const fits=x=>trend==="baixo"
    ?x>=1&&x<=18
    :x>=19&&x<=36;

  const result={
    original:n,
    value:n,
    trend,
    lows,
    highs,
    changed:false,
    reason:"Mantido"
  };

  if(trend==="empate"){
    result.reason="Sem predomínio";
    return result;
  }

  if(fits(n)){
    result.reason="Já acompanha o predomínio";
    return result;
  }

  const index=W.indexOf(n);
  const neighbors=[
    W[(index+36)%37],
    W[(index+1)%37]
  ].filter(fits);

  const frequency=x=>window.filter(v=>v===x).length;

  neighbors.sort((a,b)=>
    frequency(b)-frequency(a) ||
    (trend==="baixo"?a-b:b-a)
  );

  if(!neighbors.length){
    result.reason="Nenhum vizinho acompanha o predomínio";
    return result;
  }

  result.value=neighbors[0];
  result.changed=result.value!==n;
  result.reason="Vizinho compatível com o predomínio";
  return result;
}

let rows=[];
let storageError=false;

try{
  const saved=JSON.parse(localStorage.getItem(KEY)||"[]");
  if(Array.isArray(saved)){
    rows=saved.filter(r=>
      r&&
      Number.isInteger(r.n)&&r.n>=0&&r.n<=36&&
      (r.before===null||(
        Array.isArray(r.before)&&
        r.before.length===2&&
        r.before.every(t=>Number.isInteger(t)&&t>=0&&t<=9)&&
        r.before[0]<r.before[1]
      ))
    ).map(r=>({
      n:r.n,
      before:r.before?r.before.slice():null,
      green:r.before?covered(r.before,r.n):null
    }));
  }
}catch(e){
  storageError=true;
}

const root=document.createElement("div");
root.id=ID;
const shadow=root.attachShadow({mode:"open"});
document.documentElement.appendChild(root);

shadow.innerHTML=`
<style>
:host{
  all:initial;position:fixed;inset:0;
  z-index:2147483647;background:#10101b;color:#f5f5ff;
  font:16px Arial,sans-serif;display:block;
}
*{box-sizing:border-box}
button,textarea,select{font:inherit}
button{
  background:#28283b;color:#fff;border:1px solid #484860;
  border-radius:9px;padding:8px 11px;min-height:40px;
  cursor:pointer;touch-action:manipulation;
}
button:active{filter:brightness(1.4)}
button:focus-visible,textarea:focus-visible,select:focus-visible{
  outline:3px solid #69edc5;
}
.app{
  height:100%;max-width:820px;margin:auto;
  display:flex;flex-direction:column;
}
header{
  display:flex;align-items:center;justify-content:space-between;
  padding:10px 12px;
}
h1{font-size:20px;margin:0}
.scroll{flex:1;overflow:auto;padding:0 12px 12px}
.tools{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px}
details{margin:8px 0}
summary{padding:9px 0;cursor:pointer}
textarea{
  width:100%;min-height:80px;background:#191928;
  color:#fff;border:1px solid #484860;border-radius:9px;padding:10px;
}
select{
  padding:9px;border-radius:8px;background:#28283b;
  color:#fff;border:1px solid #484860;max-width:100%;
}
.import-tools{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.box{
  border:1px solid #42425b;border-radius:11px;
  padding:10px;margin-bottom:10px;background:#191927;
}
.active{border-color:#69edc5;background:#142b28}
.pair{font-size:32px;font-weight:bold;color:#a4ffa7;margin:5px 0}
.small{font-size:14px;color:#c0c0d3;line-height:1.4}
.title{font-size:14px;color:#d9d9ed;margin-bottom:7px}
.track{
  display:flex;gap:5px;overflow-x:auto;padding-bottom:5px;
  scrollbar-width:thin;
}
.chip{
  flex:0 0 37px;min-height:43px;text-align:center;
  border:1px solid #51516a;border-radius:7px;padding:8px 2px;
  font-size:21px;font-weight:bold;
}
.chip.changed{border-color:#e7ce69;background:#35301a}
.red{color:#ff696f}
.black{color:#f5f5ff}
.zero{color:#50dda6}
.trend{font-size:17px;font-weight:bold;color:#e7ce69;margin-top:8px}
.stats{font-size:14px;color:#d0d0df;margin:10px 0}
.block{
  border:1px solid #484860;border-radius:11px;
  padding:10px;margin-bottom:10px;background:#191927;
}
.block.open{border-color:#69edc5}
.head{
  display:flex;justify-content:space-between;
  align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:8px;
}
.block-pair{font-size:21px;font-weight:bold;color:#d5fa79}
.numbers{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px}
.cell{
  min-width:0;text-align:center;padding:7px 1px;
  border:1px solid #53536b;border-radius:7px;
}
.cell.g{border:2px solid #70ef74}
.cell.l{border:2px solid #ffb650}
.num{font-size:22px;font-weight:bold}
.mark{font-size:13px;color:#bfbfd2;margin-top:4px}
.g .mark{color:#70ef74}
.l .mark{color:#ffb650}
.empty{opacity:.3}
.before{font-size:13px;color:#bfbfd2;margin-top:7px;line-height:1.4}
.keyboard{
  background:#151522;border-top:1px solid #393950;
  padding:8px 12px max(8px,env(safe-area-inset-bottom));
}
.keys{display:grid;grid-template-columns:repeat(6,1fr);gap:5px}
.key{font-size:19px;font-weight:bold;min-height:36px;padding:5px}
.key.red{background:#41202a}
.key.black{background:#292939}
.key.zero{grid-column:1/-1;background:#164633;color:#a6ffd4}
#message{font-size:14px;color:#ffd08b;margin:7px 0}
@media(max-width:380px){.num{font-size:19px}.numbers{gap:3px}}
@media(max-height:650px){.key{min-height:29px;font-size:17px}}
</style>

<div class="app">
  <header>
    <h1>Vitória Duplas · 8</h1>
    <button id="close" aria-label="Fechar">×</button>
  </header>

  <div class="scroll">
    <div class="tools">
      <button id="undo">Apagar último</button>
      <button id="clear">Limpar</button>
    </div>

    <details>
      <summary>Importar histórico</summary>
      <textarea id="history" placeholder="Números de 0 a 36"></textarea>
      <div class="import-tools">
        <select id="order">
          <option value="newest">Mais recente primeiro</option>
          <option value="oldest">Mais antigo primeiro</option>
        </select>
        <button id="import">Importar</button>
      </div>
    </details>

    <div id="message" role="status" aria-live="polite"></div>

    <div class="box">
      <div class="title">Original · últimos 14</div>
      <div class="track" id="original"></div>
    </div>

    <div class="box">
      <div class="title">Secundária · últimos 14</div>
      <div class="track" id="secondary"></div>
      <div id="trend" class="trend"></div>
      <div id="reading" class="small"></div>
    </div>

    <div id="active" class="box active"></div>
    <div id="stats" class="stats"></div>
    <div id="blocks"></div>

    <p class="small">
      Amarelo na secundária = número trocado pelo vizinho.
      Essa linha deriva dos resultados já recebidos.
      As duplas usam os números originais.
      G/L permanece registrado pela dupla anterior.
    </p>
  </div>

  <div class="keyboard">
    <div class="keys" id="keys"></div>
  </div>
</div>
`;

const $=id=>shadow.getElementById(id);
const color=n=>n===0?"zero":RED.has(n)?"red":"black";

function message(text){
  $("message").textContent=text;
}

function save(){
  try{
    localStorage.setItem(KEY,JSON.stringify(rows));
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
    green:pair?covered(pair,n):null
  });

  message("");
  save();
  render();
}

function renderTimelines(){
  const history=rows.map(r=>r.n);
  const derived=[];

  for(let i=Math.max(0,history.length-14);i<history.length;i++){
    derived.push(secondary(history.slice(Math.max(0,i-7),i+1)));
  }

  $("original").innerHTML=history.slice(-14).reverse().map(n=>
    `<div class="chip ${color(n)}">${n}</div>`
  ).join("")||'<span class="small">Sem números</span>';

  $("secondary").innerHTML=derived.slice().reverse().map(r=>`
    <div
      class="chip ${color(r.value)} ${r.changed?"changed":""}"
      title="Original ${r.original}. ${r.reason}."
    >${r.value}</div>
  `).join("")||'<span class="small">Sem números</span>';

  if(!derived.length){
    $("trend").textContent="Aguardando números";
    $("reading").textContent="";
    return;
  }

  const last=derived[derived.length-1];

  $("trend").textContent=last.trend==="empate"
    ?"Sem predomínio"
    :`Predomínio: ${last.trend==="baixo"?"BAIXOS":"ALTOS"}`;

  $("reading").textContent=
    `Últimos ${Math.min(8,history.length)}: `+
    `${last.lows} baixos · ${last.highs} altos. `+
    (last.changed
      ?`${last.original} virou ${last.value} na secundária.`
      :`${last.original} mantido. ${last.reason}.`);
}

function render(){
  renderTimelines();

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
    <div class="small">Dois terminais · 1 vizinho por lado</div>
  `;

  const evaluated=rows.filter(r=>r.before!==null);
  const greens=evaluated.filter(r=>r.green).length;

  $("stats").textContent=
    `${rows.length} números · `+
    `${Math.floor(rows.length/SIZE)} blocos completos · `+
    `${greens} G / ${evaluated.length-greens} L`;

  const cards=[];

  for(let start=0;start<rows.length;start+=SIZE){
    const part=rows.slice(start,start+SIZE);
    const fit=best(part.map(r=>r.n));
    const open=part.length<SIZE;
    const cells=part.slice().reverse().map(r=>{
      const cls=r.before===null?"":r.green?"g":"l";
      const mark=r.before===null?"—":r.green?"G":"L";
      const title=r.before
        ?`Dupla anterior: ${r.before.join(" + ")}`
        :"Sem dupla anterior";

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

    const before=part.slice().reverse().map(r=>
      r.before?r.before.join("+"):"—"
    );

    cards.push(`
      <section class="block ${open?"open":""}">
        <div class="head">
          <strong>
            B${Math.floor(start/SIZE)+1} ·
            ${open?`${part.length}/8`:"fechado"}
          </strong>
          <span class="block-pair">
            ${fit.pair.join(" + ")}${fit.ties>1?" *":""}
          </span>
          <span class="small">Ajuste: ${fit.hits}/${part.length}</span>
        </div>

        <div class="numbers">${cells.join("")}</div>

        <div class="before">
          Duplas anteriores, na ordem dos números:<br>
          ${before.join(" · ")}
        </div>

        ${fit.ties>1?`
          <div class="small">
            * Empate: menor cobertura; depois ordem numérica.
          </div>`:""}
      </section>
    `);
  }

  $("blocks").innerHTML=cards.reverse().join("")||
    '<p class="small">O histórico aparecerá aqui.</p>';

  if(storageError){
    message("O navegador não permitiu salvar. Mantenha o quadro aberto.");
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
    message("Use somente números de 0 a 36.");
    return;
  }

  if(rows.length&&!confirm("Substituir o histórico atual?"))return;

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

  if(!storageError){
    message(`${rows.length} números importados.`);
  }

  $("history").value="";
});

$("close").addEventListener("click",()=>root.remove());

render();
})();
