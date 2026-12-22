javascript:(()=>{
"use strict";

const ID="vitoria-duplas-app";
const KEY="vitoria-tres-linhas-v1";
const OLD="vitoria-duplas-v1";

document.getElementById(ID)?.remove();

const W=[
  0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,
  23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26
];

const RED=new Set([
  1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36
]);

let history=[];
let warning="";

const valid=n=>Number.isInteger(n)&&n>=0&&n<=36;

try{
  const current=localStorage.getItem(KEY);
  const saved=JSON.parse(
    current===null
      ?localStorage.getItem(OLD)||"[]"
      :current
  );

  if(Array.isArray(saved)){
    history=saved
      .map(v=>typeof v==="number"?v:v?.n)
      .filter(valid);
  }
}catch(e){
  warning="Não foi possível recuperar o histórico salvo.";
}

function continuation(values,min=0,max=36){
  const size=values.length;
  const a=values[size-4];
  const b=values[size-3];
  const c=values[size-2];
  const d=values[size-1];

  let next=null;

  if(size>=4&&a===b&&c===d&&a!==c){
    next=d+(c-a);
  }else if(size>=3&&b===c&&c!==d){
    next=d;
  }else if(size>=3&&b===d&&b!==c){
    next=c;
  }else if(size>=3&&c-b===d-c&&d!==c){
    next=d+(d-c);
  }else if(size>=2&&c===d){
    next=d;
  }else if(size>=2&&Math.abs(d-c)===2){
    next=(c+d)/2;
  }

  return Number.isInteger(next)&&next>=min&&next<=max
    ?next
    :null;
}

function parityMode(values){
  const recent=values.slice(-14).filter(n=>n!==0);
  const odd=recent.filter(n=>n%2===1).length;
  const even=recent.length-odd;

  return {
    mode:odd>even?1:even>odd?0:null,
    odd,
    even
  };
}

function project(values,low,mode=parityMode(values).mode){
  const output=[];
  const min=low?1:19;
  const max=low?18:36;

  const fits=n=>
    n>=min&&n<=max&&
    (mode===null||n%2===mode);

  for(const n of values){
    const index=W.indexOf(n);
    const options=new Map();

    if(fits(n))options.set(n,0);

    for(let radius=1;radius<=2;radius++){
      const neighbors=[
        W[(index-radius+37)%37],
        W[(index+radius)%37]
      ];

      for(const candidate of neighbors){
        if(fits(candidate)&&!options.has(candidate)){
          options.set(candidate,radius);
        }
      }
    }

    for(let radius=3;!options.size&&radius<=18;radius++){
      const neighbors=[
        W[(index-radius+37)%37],
        W[(index+radius)%37]
      ];

      for(const candidate of neighbors){
        if(fits(candidate)){
          options.set(candidate,radius);
        }
      }
    }

    const recent=output.slice(-8);
    const target=continuation(recent,min,max);
    const last=recent[recent.length-1];

    const transition=n=>recent.slice(1).filter(
      (v,i)=>recent[i]===last&&v===n
    ).length;

    const count=n=>recent.filter(v=>v===n).length;
    const candidates=[...options.keys()];

    candidates.sort((a,b)=>
      (
        target===null
          ?0
          :Math.abs(a-target)-Math.abs(b-target)
      )||
      (
        target===null
          ?options.get(a)-options.get(b)
          :0
      )||
      transition(b)-transition(a)||
      count(b)-count(a)||
      options.get(a)-options.get(b)||
      a-b
    );

    output.push(candidates[0]);
  }

  return output;
}

function lastFiveDifferent(values){
  const unique=new Set();

  for(let i=values.length-1;i>=0&&unique.size<5;i--){
    unique.add(values[i]);
  }

  return [...unique].sort((a,b)=>a-b);
}

const root=document.createElement("div");
root.id=ID;

const sh=root.attachShadow({mode:"open"});
document.documentElement.appendChild(root);

sh.innerHTML=`
<style>
:host{
  all:initial;position:fixed;inset:0;
  z-index:2147483647;display:block;
  background:#10101b;color:#f5f5ff;
  font:16px Arial,sans-serif;
}
*{box-sizing:border-box}
button,textarea,select{font:inherit}
button{
  background:#28283b;color:#fff;
  border:1px solid #4b4b62;border-radius:8px;
  padding:6px 9px;min-height:36px;
  cursor:pointer;touch-action:manipulation;
}
button:active{filter:brightness(1.4)}
button:focus-visible,
select:focus-visible,
textarea:focus-visible{
  outline:3px solid #71e7c0;
}
.app{
  height:100%;max-width:850px;margin:auto;
  display:flex;flex-direction:column;
}
header{
  display:flex;align-items:center;
  justify-content:space-between;padding:8px 10px;
}
h1{font-size:18px;margin:0}
.scroll{
  flex:1;min-height:0;overflow:auto;
  padding:0 12px 12px;
}
.tools{
  display:flex;gap:7px;flex-wrap:wrap;
  margin-bottom:8px;
}
details{margin-bottom:12px}
summary{padding:10px 0;cursor:pointer}
textarea{
  width:100%;min-height:85px;padding:10px;
  background:#191928;color:#fff;
  border:1px solid #4b4b62;border-radius:9px;
}
select{
  max-width:100%;background:#28283b;color:#fff;
  border:1px solid #4b4b62;border-radius:8px;
  padding:9px;
}
.import-tools{
  display:flex;gap:7px;flex-wrap:wrap;margin-top:7px;
}
.box{
  background:#191927;border:1px solid #46465e;
  border-radius:10px;padding:8px;margin-bottom:8px;
}
.head{
  display:flex;align-items:center;
  justify-content:space-between;gap:5px;
  white-space:nowrap;margin-bottom:6px;
}
.title{font-size:14px;color:#d4d4e5}
.parity{font-size:14px;color:#bfc5d6}
.next{font-size:14px;color:#9affc2}
.track{
  display:flex;flex-wrap:nowrap;gap:4px;
  overflow-x:auto;overflow-y:hidden;
  padding-bottom:3px;scrollbar-width:thin;
  touch-action:pan-x;cursor:grab;
  user-select:none;-webkit-user-select:none;
}
.track:active{cursor:grabbing}
.chip{
  flex:0 0 31px;min-height:34px;
  display:flex;align-items:center;justify-content:center;
  border:1px solid #52526c;border-radius:6px;
  font-size:18px;font-weight:bold;
}
.recent-five{
  display:flex;align-items:center;gap:8px;
  margin-top:6px;padding-top:6px;
  border-top:1px solid #333348;white-space:nowrap;
}
.five-label{font-size:14px;color:#aeb6c9}
.five{display:flex;gap:4px;flex-wrap:nowrap}
.five .chip{
  min-width:30px;min-height:30px;
  font-size:17px;border-color:#557b72;
}
.red{color:#ff7077}
.black{color:#f6f6ff}
.zero{color:#54dfa5}
.keyboard{
  background:#151522;border-top:1px solid #36364c;
  padding:8px 12px max(8px,env(safe-area-inset-bottom));
}
.keys{
  display:grid;grid-template-columns:repeat(6,1fr);gap:5px;
}
.key{
  min-height:34px;padding:4px;
  font-size:18px;font-weight:bold;
}
.key.red{background:#40212b}
.key.black{background:#282839}
.key.zero{
  grid-column:1/-1;background:#174936;color:#acffd7;
}
#message{color:#ffd18a;font-size:14px;margin:5px 0}
#message:empty{display:none}
@media(max-height:650px){
  .key{min-height:29px;font-size:17px}
  header{padding:6px 10px}
  .box{padding:7px;margin-bottom:7px}
  .chip{min-height:31px}
}
</style>

<div class="app">
  <header>
    <h1>Vitória · Três Linhas</h1>
    <button id="close" aria-label="Fechar">×</button>
  </header>

  <div class="scroll">
    <div class="tools">
      <button id="undo">Apagar último</button>
      <button id="clear">Limpar</button>
    </div>

    <details>
      <summary>Importar histórico</summary>
      <textarea
        id="input"
        placeholder="Cole os números de 0 a 36"
      ></textarea>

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
      <div class="head">
        <span class="title">Original</span>
        <span class="parity" id="original-parity"></span>
        <strong class="next" id="original-next"></strong>
      </div>
      <div class="track" id="original"></div>
      <div class="recent-five">
        <span class="five-label">5 únicos</span>
        <div class="five" id="original-five"></div>
      </div>
    </div>

    <div class="box">
      <div class="head">
        <span class="title">Baixos</span>
        <span class="parity" id="low-parity"></span>
        <strong class="next" id="low-next"></strong>
      </div>
      <div class="track" id="low"></div>
      <div class="recent-five">
        <span class="five-label">5 únicos</span>
        <div class="five" id="low-five"></div>
      </div>
    </div>

    <div class="box">
      <div class="head">
        <span class="title">Altos</span>
        <span class="parity" id="high-parity"></span>
        <strong class="next" id="high-next"></strong>
      </div>
      <div class="track" id="high"></div>
      <div class="recent-five">
        <span class="five-label">5 únicos</span>
        <div class="five" id="high-five"></div>
      </div>
    </div>
  </div>

  <div class="keyboard">
    <div class="keys" id="keys"></div>
  </div>
</div>
`;

const $=id=>sh.getElementById(id);

const color=n=>n===0
  ?"zero"
  :RED.has(n)?"red":"black";

function save(){
  try{
    localStorage.setItem(KEY,JSON.stringify(history));
    warning="";
  }catch(e){
    warning="O navegador não permitiu salvar. Mantenha o quadro aberto.";
  }
}

function fill(id,values){
  const position=$(id).scrollLeft;

  $(id).innerHTML=values.slice().reverse().map(n=>`
    <div class="chip ${color(n)}">${n}</div>
  `).join("");

  $(id).scrollLeft=position;

  $(id+"-five").innerHTML=lastFiveDifferent(values).map(n=>`
    <div class="chip ${color(n)}">${n}</div>
  `).join("");

  const recent=values.slice(-14);
  const odd=recent.filter(n=>n%2===1).length;
  const even=recent.filter(n=>n>0&&n%2===0).length;
  const zeros=recent.filter(n=>n===0).length;

  $(id+"-parity").textContent=odd>even
    ?`Ímpar ${odd} · Par ${even}`
    :`Par ${even} · Ímpar ${odd}`;

  if(zeros){
    $(id+"-parity").textContent+=` · 0:${zeros}`;
  }

  $(id+"-parity").title=
    "Contagem dos últimos 14 números; zero neutro.";

  const selected=parityMode(history);

  if(id!=="original"){
    $(id+"-parity").textContent=selected.mode===null
      ?"Empate"
      :selected.mode===1?"Ímpares":"Pares";

    $(id+"-parity").title=
      `Últimos 14 originais: ${selected.odd} ímpares e `+
      `${selected.even} pares; zero neutro.`;
  }

  let next=continuation(
    values.slice(-8),
    id==="low"?1:id==="high"?19:0,
    id==="low"?18:36
  );

  if(
    id!=="original"&&
    next!==null&&
    selected.mode!==null&&
    next%2!==selected.mode
  ){
    next=null;
  }

  $(id+"-next").textContent=
    `Próx. ${next===null?"—":next}`;
}

function render(){
  fill("original",history);
  fill("low",project(history,true));
  fill("high",project(history,false));
  $("message").textContent=warning;
}

$("keys").innerHTML=Array.from({length:37},(_,n)=>`
  <button class="key ${color(n)}" data-n="${n}">${n}</button>
`).join("");

$("keys").addEventListener("click",e=>{
  const key=e.target.closest("button[data-n]");
  if(!key)return;

  history.push(Number(key.dataset.n));
  save();
  render();
});

$("undo").addEventListener("click",()=>{
  if(!history.length)return;

  history.pop();
  save();
  render();
});

$("clear").addEventListener("click",()=>{
  if(!history.length)return;
  if(!confirm("Apagar todo o histórico?"))return;

  history=[];
  save();
  render();
});

$("import").addEventListener("click",()=>{
  const text=$("input").value.trim();

  if(!text){
    $("message").textContent="Cole o histórico primeiro.";
    return;
  }

  const tokens=text.split(/[\s,;|]+/).filter(Boolean);

  if(tokens.some(t=>
    !/^\d{1,2}$/.test(t)||!valid(Number(t))
  )){
    $("message").textContent="Use somente números de 0 a 36.";
    return;
  }

  if(history.length&&!confirm("Substituir o histórico atual?")){
    return;
  }

  history=tokens.map(Number);

  if($("order").value==="newest"){
    history.reverse();
  }

  save();
  render();
  $("input").value="";
});

$("close").addEventListener("click",()=>root.remove());

let syncing=false;

for(const id of ["original","low","high"]){
  const track=$(id);
  let drag=null;

  track.addEventListener("pointerdown",e=>{
    if(e.pointerType!=="mouse")return;

    drag={
      x:e.clientX,
      left:track.scrollLeft
    };

    track.setPointerCapture(e.pointerId);
  });

  track.addEventListener("pointermove",e=>{
    if(drag){
      track.scrollLeft=drag.left+drag.x-e.clientX;
    }
  });

  track.addEventListener("pointerup",()=>{
    drag=null;
  });

  track.addEventListener("pointercancel",()=>{
    drag=null;
  });

  track.addEventListener("scroll",()=>{
    if(syncing)return;
    syncing=true;

    for(const other of ["original","low","high"]){
      if(other!==id){
        $(other).scrollLeft=track.scrollLeft;
      }
    }

    requestAnimationFrame(()=>{
      syncing=false;
    });
  });
}

render();
})();
