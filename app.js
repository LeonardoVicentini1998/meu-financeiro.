const $=id=>document.getElementById(id);
const KEY="meu-financeiro-v1";
const CARD_KEY="meu-financeiro-cartao-alimentacao-v1";
const WEEKEND_LIMITS_KEY="meu-financeiro-limites-fim-de-semana-v1";
let weekendLimits=JSON.parse(localStorage.getItem(WEEKEND_LIMITS_KEY)||"{}");
let weekendShown=weekendStartFor(new Date());
let entries=JSON.parse(localStorage.getItem(KEY)||"[]");
let cardEntries=JSON.parse(localStorage.getItem(CARD_KEY)||"[]");
let shown=new Date();
let homeShown=new Date();
let cardShown=new Date();
let editing=null;
let cardEditing=null;
const money=n=>Number(n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const pad=n=>String(n).padStart(2,"0");
const iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
// Calendário gregoriano: calcula automaticamente 28, 29 (bissexto), 30 ou 31 dias.
const daysInMonth=(year,monthIndex)=>new Date(year,monthIndex+1,0).getDate();
const dateForMonth=month=>{const today=new Date();
const year=month.getFullYear(), monthIndex=month.getMonth();
const day=Math.min(today.getDate(),daysInMonth(year,monthIndex));
return iso(new Date(year,monthIndex,day));
};
const moveMonth=(month,amount)=>new Date(month.getFullYear(),month.getMonth()+amount,1);
const isValidCalendarDate=value=>{const parts=String(value||"").split("-");if(parts.length!==3||parts.some(part=>part.trim()===""||!Number.isInteger(Number(part))))return false;const [year,month,day]=parts.map(Number);return parts[0].length===4&&parts[1].length===2&&parts[2].length===2&&year>=1&&month>=1&&month<=12&&day>=1&&day<=daysInMonth(year,month-1);};
const entryDateForShownMonth=()=>dateForMonth(shown);
const cardEntryDate=()=>dateForMonth(cardShown);
const monthKey=d=>d.getFullYear()+"-"+pad(d.getMonth()+1);
function weekendStartFor(date){const d=new Date(date.getFullYear(),date.getMonth(),date.getDate());const day=d.getDay();const delta=day===5?0:day===6?-1:day===0?-2:(5-day+7)%7;d.setDate(d.getDate()+delta);return d}
function shiftDate(date,days){const d=new Date(date.getFullYear(),date.getMonth(),date.getDate());d.setDate(d.getDate()+days);return d}
function weekendKey(date){return iso(date)}
function weekendExpenses(){const start=weekendKey(weekendShown),end=weekendKey(shiftDate(weekendShown,2)),weekendCategories=["Mercado","Comer fora","Lazer"];return entries.filter(e=>e.type==="expense"&&weekendCategories.includes(e.category)&&e.date>=start&&e.date<=end).sort((x,y)=>y.date.localeCompare(x.date)||y.id-x.id)}
function renderWeekend(){if(!$("weekendScreen")||$("weekendScreen").hidden)return;const key=weekendKey(weekendShown),end=shiftDate(weekendShown,2),list=weekendExpenses(),spent=list.reduce((sum,e)=>sum+Number(e.amount||0),0),limit=Number(weekendLimits[key]||0),remaining=limit-spent;$("weekendPeriod").textContent=weekendShown.toLocaleDateString("pt-BR")+" a "+end.toLocaleDateString("pt-BR");$("weekendLimit").value=weekendLimits[key]??"";$("weekendSpent").textContent=money(spent);$("weekendRemaining").textContent=money(remaining);$("weekendRemaining").style.color=remaining<0?"#ff7d85":"#62d6a3";$("weekendStatus").textContent=limit>0?(remaining<0?"Você ultrapassou o limite deste fim de semana.":"Você ainda tem "+money(remaining)+" disponíveis."):"Defina um limite para acompanhar seus gastos."; $("weekendEntries").innerHTML=list.length?list.map(e=>'<article class="entry"><div><span class="desc">'+escapeHtml(e.description)+'</span><small>'+escapeHtml(e.category)+' · '+new Date(e.date+"T12:00:00").toLocaleDateString("pt-BR")+'</small></div><strong class="out">− '+money(e.amount)+'</strong></article>').join(""):'<div class="empty">Nenhuma despesa registrada neste fim de semana.<br>Os lançamentos de sexta, sábado e domingo aparecerão aqui automaticamente.</div>'}
function saveWeekendLimit(){const key=weekendKey(weekendShown),value=$("weekendLimit").value.trim();if(value===""){delete weekendLimits[key]}else{const amount=Math.round(Number(value)*100)/100;if(!Number.isFinite(amount)||amount<0){alert("Informe um limite válido.");return;}weekendLimits[key]=amount;}localStorage.setItem(WEEKEND_LIMITS_KEY,JSON.stringify(weekendLimits));renderWeekend()}
function save(){localStorage.setItem(KEY,JSON.stringify(entries));
render()}

function renderHome(){const homeKey=monthKey(homeShown);
const homeList=entries.filter(e=>e.date.startsWith(homeKey));
const homeIncome=homeList.filter(e=>e.type==="income").reduce((a,e)=>a+e.amount,0);
const homeExpense=homeList.filter(e=>e.type==="expense").reduce((a,e)=>a+e.amount,0);
const homeBalance=homeIncome-homeExpense;
$("homeMonth").textContent=pad(homeShown.getMonth()+1)+"/"+homeShown.getFullYear();
$("homeBalance").textContent=money(homeBalance);
$("homeBalance").style.color=homeBalance<0?"#ff7d85":"#f4f4f5";
$("homeIncome").textContent=money(homeIncome);
$("homeExpense").textContent=money(homeExpense);
}

function render(){renderHome();renderWeekend();const key=monthKey(shown);
const list=entries.filter(e=>e.date.startsWith(key));
const inc=list.filter(e=>e.type==="income").reduce((a,e)=>a+e.amount,0);
const out=list.filter(e=>e.type==="expense").reduce((a,e)=>a+e.amount,0);
const monthlyBalance=inc-out;
$("month").textContent=shown.toLocaleDateString("pt-BR",{month:"long",year:"numeric"});
$("balance").textContent=money(monthlyBalance);
$("balance").style.color=monthlyBalance<0?"#ff7d85":"#f4f4f5";
$("income").textContent=money(inc);
$("expense").textContent=money(out);
$("count").textContent=list.length+(list.length===1?" item":" itens");
const sorted=[...list].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
$("entries").innerHTML=sorted.length?sorted.map(e=>'<article class="entry"><button data-edit="'+e.id+'"><span class="desc">'+escapeHtml(e.description)+'</span><small>'+escapeHtml(e.category)+' · '+new Date(e.date+"T12:00:00").toLocaleDateString("pt-BR")+'</small></button><strong class="'+(e.type==="income"?"in":"out")+'">'+(e.type==="income"?"+ ":"− ")+money(e.amount)+'</strong></article>').join():'<div class="empty">Nenhum lançamento neste mês.<br>Toque em Entrada ou Despesa para começar.</div>'}

let annualMode="finance";
function renderAnnual(mode=annualMode){annualMode=mode;const isCard=annualMode==="card";const source=isCard?cardEntries:entries;const current=isCard?cardShown:shown;const years=[...new Set([...source.map(e=>Number(e.date.slice(0,4))),new Date().getFullYear(),current.getFullYear()])].filter(Number.isFinite).sort((a,b)=>b-a);
const select=$("annualYear");
const selected=select.value?Number(select.value):current.getFullYear();
select.innerHTML=years.map(y=>'<option value="'+y+'">'+y+'</option>').join("");
select.value=String(years.includes(selected)?selected:years[0]);
const year=Number(select.value);
const yearEntries=source.filter(e=>Number(e.date.slice(0,4))===year);
const total=yearEntries.reduce((sum,e)=>sum+(isCard?(e.type==="credit"?e.amount:-e.amount):(e.type==="income"?e.amount:-e.amount)),0);
$("annualLabel").textContent=(isCard?"Saldo do cartão em ":"Saldo total de ")+year;
$("annualBalance").textContent=money(total);
$("annualBalance").style.color=total<0?"#ff7d85":"#62d6a3";
$("annualMonths").innerHTML=Array.from({length:12},(_,i)=>{const m=String(i+1).padStart(2,"0");
const items=yearEntries.filter(e=>e.date.slice(5,7)===m);
const balance=items.reduce((sum,e)=>sum+(isCard?(e.type==="credit"?e.amount:-e.amount):(e.type==="income"?e.amount:-e.amount)),0);
return '<article class="annualMonth"><span>'+new Date(year,i,1).toLocaleDateString("pt-BR",{month:"long"})+'</span><strong class="'+(balance<0?"negative":"positive")+'">'+money(balance)+'</strong></article>'}).join("");
$("annualScreen").querySelector("h2").textContent=isCard?"Resumo anual · Cartão alimentação":"Resumo anual";
$("annualScreen").querySelector(".annualCard small").textContent=isCard?"Valores recebidos menos compras de janeiro a dezembro.":"Entradas menos despesas de janeiro a dezembro. Um saldo negativo também é mantido no cálculo.";
}

function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

function openEditor(type,item=null){editing=item?item.id:null;$("formTitle").textContent=item?"Editar lançamento":type==="income"?"Nova entrada":"Nova despesa";$("description").value=item?.description||"";$("amount").value=item?.amount??"";$("category").value=item?.category||(type==="income"?"Salário":"Outros");$("date").value=item?item.date:entryDateForShownMonth();$("delete").hidden=!item;$("entryForm").dataset.type=item?.type||type;$("editor").showModal()}

function renderCard(){const key=monthKey(cardShown);$("cardMonth").textContent=cardShown.toLocaleDateString("pt-BR",{month:"long",year:"numeric"});const list=cardEntries.filter(e=>e.date.startsWith(key));const credits=list.filter(e=>e.type==="credit").reduce((sum,e)=>sum+e.amount,0);const purchases=list.filter(e=>e.type==="purchase").reduce((sum,e)=>sum+e.amount,0);const balance=credits-purchases;$("cardBalance").textContent=money(balance);$("cardBalance").style.color=balance<0?"#ff7d85":"#f4f4f5";$("cardCredits").textContent=money(credits);$("cardPurchases").textContent=money(purchases);$("cardCount").textContent=list.length+(list.length===1?" item":" itens");const sorted=[...list].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);$("cardEntries").innerHTML=sorted.length?sorted.map(e=>'<article class="entry"><button data-card-edit="'+e.id+'"><span class="desc">'+escapeHtml(e.description)+'</span><small>'+(e.type==="credit"?"Valor recebido":"Compra")+' · '+new Date(e.date+"T12:00:00").toLocaleDateString("pt-BR")+'</small></button><strong class="'+(e.type==="credit"?"in":"out")+'">'+(e.type==="credit"?"+ ":"− ")+money(e.amount)+'</strong></article>').join():'<div class="empty">Nenhuma movimentação neste mês.<br>Adicione o valor recebido ou registre uma compra.</div>'}

function openCardEditor(type,item=null){cardEditing=item?item.id:null;$("cardFormTitle").textContent=item?"Editar movimentação":type==="credit"?"Adicionar saldo ao cartão":"Registrar compra";$("cardDescription").value=item?.description||"";$("cardAmount").value=item?.amount??"";$("cardDate").value=item?item.date:cardEntryDate();$("deleteCardEntry").hidden=!item;$("cardForm").dataset.type=item?.type||type;$("cardEditor").showModal()}

function saveCard(){localStorage.setItem(CARD_KEY,JSON.stringify(cardEntries));renderCard()}$("closeEditor").addEventListener("click",()=>$("editor").close());function moveShownMonth(amount){shown=moveMonth(shown,amount);render()}function moveHomeShownMonth(amount){homeShown=moveMonth(homeShown,amount);renderHome()}$("prev").onclick=()=>moveShownMonth(-1);$("next").onclick=()=>moveShownMonth(1);$("homeMonthPrev").onclick=()=>moveHomeShownMonth(-1);$("homeMonthNext").onclick=()=>moveHomeShownMonth(1);
const BIBLE_DATA_ROOT="https://raw.githubusercontent.com/GuilhermeGms3/scriptorium-os/main/generated/corpora/biblia-portuguesa-mundial/2026-08-19/";
const BIBLE_EXCLUDED=new Set(["esther","daniel","1-esdras","prayer-of-manasseh","psalm-151","3-maccabees","2-esdras","4-maccabees"]);
let bibleManifest=null,bibleBook=null,bibleChapter=1,bibleVerse=1,bibleVerses=[],bibleRequest=0;
async function loadBibleManifest(){
 if(bibleManifest)return bibleManifest;
 const response=await fetch(BIBLE_DATA_ROOT+"manifest.json");
 if(!response.ok)throw new Error("Não foi possível acessar a lista de livros.");
 const data=await response.json();
 const books=data.books.filter(book=>!BIBLE_EXCLUDED.has(book.id));
 if(books.length!==73)throw new Error("A fonte não retornou os 73 livros esperados.");
 bibleManifest={...data,books};
 return bibleManifest;
}
function selectedBibleBook(){return bibleManifest?.books.find(book=>book.id===bibleBook)||bibleManifest?.books[0]}
function updateBibleChapterOptions(book,selected=1){
 $("bibleChapter").innerHTML=Array.from({length:book.chapters},(_,i)=>'<option value="'+(i+1)+'">Capítulo '+(i+1)+'</option>').join("");
 bibleChapter=Math.min(Math.max(1,selected),book.chapters);
 $("bibleChapter").value=String(bibleChapter);
}
function renderSelectedBibleVerse(){
 const book=selectedBibleBook();
 if($("bibleVerse").value==="all"){
  const html=bibleVerses.map(verse=>{
   const number=Number(verse.verse??verse.ref?.verseStart);
   const translations=verse.translations||{};
   const edition=verse.editionId||bibleManifest.editionId;
   const text=translations[edition]||Object.values(translations)[0]||"";
   return '<p class="bibleVerse"><sup>'+escapeHtml(number)+'</sup> '+escapeHtml(text)+'</p>';
  }).join("");
  $("bibleText").innerHTML=html;
  $("bibleStatus").textContent=book.name+" · Capítulo "+bibleChapter+" · Capítulo completo";
  $("bibleChapterTitle").textContent=book.name+" · Capítulo "+bibleChapter;
  return;
 }
 const verse=bibleVerses.find(item=>Number(item.verse??item.ref?.verseStart)===bibleVerse);
 if(!verse){$("bibleText").innerHTML="";$("bibleStatus").textContent="Versículo não encontrado neste capítulo.";return;}
 const translations=verse.translations||{};
 const edition=verse.editionId||bibleManifest.editionId;
 const text=translations[edition]||Object.values(translations)[0]||"";
 $("bibleText").innerHTML='<p class="bibleVerse"><sup>'+escapeHtml(bibleVerse)+'</sup> '+escapeHtml(text)+'</p>';
 $("bibleStatus").textContent=book.name+" · Capítulo "+bibleChapter+" · Versículo "+bibleVerse;
 $("bibleChapterTitle").textContent=book.name+" · "+bibleChapter+":"+bibleVerse;
}
async function loadBibleChapter(){
 const book=selectedBibleBook();
 if(!book)return;
 const request=++bibleRequest;
 const path=book.chapterFiles[String(bibleChapter)];
 $("bibleChapterTitle").textContent=book.name+" · Capítulo "+bibleChapter;
 $("bibleStatus").textContent="Carregando versículos...";
 $("bibleText").innerHTML="";
 $("bibleVerse").disabled=true;
 $("biblePrev").disabled=$("biblePrevBottom").disabled=bibleManifest.books[0].id===book.id&&bibleChapter===1;
 $("bibleNext").disabled=$("bibleNextBottom").disabled=bibleManifest.books[bibleManifest.books.length-1].id===book.id&&bibleChapter===book.chapters;
 try{
  if(!path)throw new Error("Este capítulo não está disponível na fonte.");
  const response=await fetch(BIBLE_DATA_ROOT+path);
  if(!response.ok)throw new Error("Não foi possível carregar este capítulo. Verifique sua conexão e tente novamente.");
  const data=await response.json();
  if(request!==bibleRequest)return;
  bibleVerses=Array.isArray(data.verses)?data.verses:[];
  if(!bibleVerses.length)throw new Error("Este capítulo está sem texto disponível.");
  bibleVerse=Number(bibleVerses[0].verse??bibleVerses[0].ref?.verseStart??1);
  $("bibleVerse").innerHTML='<option value="all">Capítulo inteiro</option>'+bibleVerses.map(verse=>{
   const number=Number(verse.verse??verse.ref?.verseStart);
   return '<option value="'+number+'">Versículo '+number+'</option>';
  }).join("");
  $("bibleVerse").value=String(bibleVerse);
  $("bibleVerse").disabled=false;
  renderSelectedBibleVerse();
  $("bibleText").scrollIntoView({block:"start",behavior:"smooth"});
  $("biblePrev").disabled=$("biblePrevBottom").disabled=bibleManifest.books[0].id===book.id&&bibleChapter===1;
  $("bibleNext").disabled=$("bibleNextBottom").disabled=bibleManifest.books[bibleManifest.books.length-1].id===book.id&&bibleChapter===book.chapters;
 }catch(error){
  if(request!==bibleRequest)return;
  $("bibleVerse").innerHTML='<option value="">Indisponível</option>';
  $("bibleStatus").textContent=error.message||"Erro ao carregar o capítulo. Tente novamente.";
  $("bibleText").innerHTML='<button id="bibleRetry" class="ghost" type="button">Tentar novamente</button>';
  $("bibleText").querySelector("#bibleRetry").onclick=loadBibleChapter;
 }
}
function moveBibleChapter(direction){
 const book=selectedBibleBook();if(!book)return;
 let next=bibleChapter+direction,index=bibleManifest.books.findIndex(item=>item.id===book.id);
 if(next<1&&index>0){const previous=bibleManifest.books[index-1];bibleBook=previous.id;$("bibleBook").value=bibleBook;updateBibleChapterOptions(previous,previous.chapters);}
 else if(next>book.chapters&&index<bibleManifest.books.length-1){const following=bibleManifest.books[index+1];bibleBook=following.id;$("bibleBook").value=bibleBook;updateBibleChapterOptions(following,1);}
 else if(next<1||next>book.chapters)return;
 else updateBibleChapterOptions(book,next);
 loadBibleChapter();
}
async function setBottomNav(section){const finance=section==="finance";$("bottomFinanceOpen").classList.toggle("active",finance);$("bottomBibleOpen").classList.toggle("active",!finance);$("bottomFinanceOpen").toggleAttribute("aria-current",finance);$("bottomBibleOpen").toggleAttribute("aria-current",!finance);if(finance){$("bottomFinanceOpen").setAttribute("aria-current","page");$("bottomBibleOpen").removeAttribute("aria-current")}else{$("bottomBibleOpen").setAttribute("aria-current","page");$("bottomFinanceOpen").removeAttribute("aria-current")}}
async function showBible(){
 $("topHeader").hidden=true;
 setBottomNav("bible");
 $("mainScreen").hidden=true;$("financeScreen").hidden=true;$("cardScreen").hidden=true;$("weekendScreen").hidden=true;$("annualScreen").hidden=true;$("bibleScreen").hidden=false;
 if(bibleManifest){if(!bibleBook){bibleBook=bibleManifest.books[0].id;$("bibleBook").value=bibleBook;updateBibleChapterOptions(selectedBibleBook());}loadBibleChapter();return;}
 $("bibleStatus").textContent="Carregando os 73 livros...";
 try{
  const data=await loadBibleManifest();
  $("bibleBook").innerHTML=data.books.map(book=>'<option value="'+escapeHtml(book.id)+'">'+escapeHtml(book.name)+'</option>').join("");
  bibleBook=data.books[0].id;$("bibleBook").value=bibleBook;updateBibleChapterOptions(data.books[0]);await loadBibleChapter();
 }catch(error){$("bibleStatus").textContent=error.message||"Não foi possível carregar a Bíblia. Verifique sua conexão e tente novamente.";$("bibleText").innerHTML='<button id="bibleRetry" class="ghost" type="button">Tentar novamente</button>';$("bibleText").querySelector("#bibleRetry").onclick=()=>{bibleManifest=null;showBible()};}
}
let swipeStartX=null;
document.addEventListener("touchstart",e=>{if(e.changedTouches.length)swipeStartX=e.changedTouches[0].clientX},{passive:true});
document.addEventListener("touchend",e=>{if(swipeStartX===null||!e.changedTouches.length)return;const delta=e.changedTouches[0].clientX-swipeStartX;swipeStartX=null;if(Math.abs(delta)<90)return;if(!$("bibleScreen").hidden)moveBibleChapter(delta<0?1:-1)},{passive:true});

function showFinance(){ $("topHeader").hidden=false; setBottomNav("finance");$("mainScreen").hidden=true;$("cardScreen").hidden=true;$("weekendScreen").hidden=true;$("bibleScreen").hidden=true;$("annualScreen").hidden=true;$("financeScreen").hidden=false;render() }
function showWeekend(){ $("topHeader").hidden=false;setBottomNav("finance");$("mainScreen").hidden=true;$("financeScreen").hidden=true;$("cardScreen").hidden=true;$("bibleScreen").hidden=true;$("annualScreen").hidden=true;$("weekendScreen").hidden=false;renderWeekend() }

function showHome(){ $("topHeader").hidden=false; setBottomNav("finance");$("financeScreen").hidden=true;$("cardScreen").hidden=true;$("weekendScreen").hidden=true;$("bibleScreen").hidden=true;$("annualScreen").hidden=true;$("mainScreen").hidden=false }
$("homeFinanceOpen").onclick=showFinance;$("financeBack").onclick=showHome;$("bibleBack").onclick=showHome;$("bottomFinanceOpen").onclick=showHome;$("bottomBibleOpen").onclick=showBible;
$("bibleBook").onchange=()=>{bibleBook=$("bibleBook").value;const book=selectedBibleBook();updateBibleChapterOptions(book,1);loadBibleChapter()};
$("bibleChapter").onchange=()=>{bibleChapter=Number($("bibleChapter").value);loadBibleChapter()};
$("bibleVerse").onchange=()=>{if($("bibleVerse").value!=="all")bibleVerse=Number($("bibleVerse").value);renderSelectedBibleVerse()};
$("biblePrev").onclick=$("biblePrevBottom").onclick=()=>moveBibleChapter(-1);
$("bibleNext").onclick=$("bibleNextBottom").onclick=()=>moveBibleChapter(1);
$("homeCardOpen").onclick=()=>{$("topHeader").hidden=false;setBottomNav("finance");$("mainScreen").hidden=true;$("bibleScreen").hidden=true;$("weekendScreen").hidden=true;$("cardScreen").hidden=false;renderCard()};
$("homeWeekendOpen").onclick=showWeekend;$("weekendBack").onclick=showHome;$("weekendPrev").onclick=()=>{weekendShown=shiftDate(weekendShown,-7);renderWeekend()};$("weekendNext").onclick=()=>{weekendShown=shiftDate(weekendShown,7);renderWeekend()};$("saveWeekendLimit").onclick=saveWeekendLimit;
$("annualOpen").onclick=()=>{$("topHeader").hidden=false;setBottomNav("finance");$("mainScreen").hidden=true;$("financeScreen").hidden=true;$("cardScreen").hidden=true;$("bibleScreen").hidden=true;$("annualScreen").hidden=false;renderAnnual("finance")};$("cardAnnualOpen").onclick=()=>{$("topHeader").hidden=false;setBottomNav("finance");$("mainScreen").hidden=true;$("financeScreen").hidden=true;$("cardScreen").hidden=true;$("bibleScreen").hidden=true;$("annualScreen").hidden=false;renderAnnual("card")};$("annualBack").onclick=()=>{if(annualMode==="card"){$("annualScreen").hidden=true;$("cardScreen").hidden=false;renderCard()}else showHome()};$("annualYear").onchange=()=>renderAnnual();$("addIncome").onclick=()=>openEditor("income");$("addExpense").onclick=()=>openEditor("expense");$("entries").onclick=e=>{const b=e.target.closest("[data-edit]");if(b){const item=entries.find(x=>x.id===Number(b.dataset.edit));if(item)openEditor(item.type,item)}};$("entryForm").onsubmit=e=>{e.preventDefault();const item={id:editing??Date.now(),type:$("entryForm").dataset.type,description:$("description").value.trim(),amount:Math.round(Number($("amount").value)*100)/100,category:$("category").value,date:$("date").value};if(!item.description||!isValidCalendarDate(item.date)||!Number.isFinite(item.amount)||item.amount<=0)return;if(editing===null)entries.push(item);else entries=entries.map(x=>x.id===editing?item:x);$("editor").close();save()};$("delete").onclick=()=>{if(editing!==null&&confirm("Excluir este lançamento?")){entries=entries.filter(x=>x.id!==editing);$("editor").close();save()}};$("clearMonth").onclick=()=>{const key=monthKey(shown);const count=entries.filter(e=>e.date.startsWith(key)).length;if(!count){alert("Não há lançamentos para limpar neste mês.");return;}if(confirm("Apagar todos os "+count+" lançamentos de "+pad(shown.getMonth()+1)+"/"+shown.getFullYear()+"? Essa ação não pode ser desfeita.")){entries=entries.filter(e=>!e.date.startsWith(key));save();}};$("backup").onclick=()=>{const blob=new Blob([JSON.stringify({app:"Meu Financeiro",version:3,exportedAt:new Date().toISOString(),entries,cardEntries,weekendLimits},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="backup-meu-financeiro.json";a.click();URL.revokeObjectURL(a.href)};

function moveCardShownMonth(amount){cardShown=moveMonth(cardShown,amount);renderCard()}$("cardBack").onclick=showHome;$("cardPrev").onclick=()=>moveCardShownMonth(-1);$("cardNext").onclick=()=>moveCardShownMonth(1);$("cardClearMonth").onclick=()=>{const key=monthKey(cardShown);const count=cardEntries.filter(e=>e.date.startsWith(key)).length;if(!count){alert("Não há movimentações para limpar neste mês do cartão alimentação.");return;}if(confirm("Apagar as "+count+" movimentações do cartão alimentação de "+pad(cardShown.getMonth()+1)+"/"+cardShown.getFullYear()+"? Essa ação não pode ser desfeita.")){cardEntries=cardEntries.filter(e=>!e.date.startsWith(key));saveCard();}};$("cardAddCredit").onclick=()=>openCardEditor("credit");$("cardAddPurchase").onclick=()=>openCardEditor("purchase");$("closeCardEditor").onclick=()=>$("cardEditor").close();$("cardEntries").onclick=e=>{const b=e.target.closest("[data-card-edit]");if(b){const item=cardEntries.find(x=>x.id===Number(b.dataset.cardEdit));if(item)openCardEditor(item.type,item)}};$("cardForm").onsubmit=e=>{e.preventDefault();const item={id:cardEditing??Date.now(),type:$("cardForm").dataset.type,description:$("cardDescription").value.trim(),amount:Math.round(Number($("cardAmount").value)*100)/100,date:$("cardDate").value};if(!item.description||!isValidCalendarDate(item.date)||!Number.isFinite(item.amount)||item.amount<=0)return;if(cardEditing===null)cardEntries.push(item);else cardEntries=cardEntries.map(x=>x.id===cardEditing?item:x);$("cardEditor").close();saveCard()};$("deleteCardEntry").onclick=()=>{if(cardEditing!==null&&confirm("Excluir esta movimentação do cartão?")){cardEntries=cardEntries.filter(x=>x.id!==cardEditing);$("cardEditor").close();saveCard()}};

// Verifica atualizações do aplicativo automaticamente no Safari.
if("serviceWorker" in navigator){
  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" });
      await registration.update();
      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            installing.postMessage("SKIP_WAITING");
          }
        });
      });
      let hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (hadController) window.location.reload();
        hadController = true;
      });
    } catch (error) {
      console.error("Não foi possível verificar atualizações:", error);
    }
  });
}
render();
