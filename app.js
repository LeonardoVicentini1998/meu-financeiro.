const $=id=>document.getElementById(id);
const KEY="meu-financeiro-v1";
const CARD_KEY="meu-financeiro-cartao-alimentacao-v1";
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

function render(){renderHome();const key=monthKey(shown);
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

function renderAnnual(){const years=[...new Set([...entries.map(e=>Number(e.date.slice(0,4))),new Date().getFullYear(),shown.getFullYear()])].filter(Number.isFinite).sort((a,b)=>b-a);
const select=$("annualYear");
const selected=select.value?Number(select.value):shown.getFullYear();
select.innerHTML=years.map(y=>'<option value="'+y+'">'+y+'</option>').join("");
select.value=String(years.includes(selected)?selected:years[0]);
const year=Number(select.value);
const yearEntries=entries.filter(e=>Number(e.date.slice(0,4))===year);
const total=yearEntries.reduce((sum,e)=>sum+(e.type==="income"?e.amount:-e.amount),0);
$("annualLabel").textContent="Saldo total de "+year;
$("annualBalance").textContent=money(total);
$("annualBalance").style.color=total<0?"#ff7d85":"#62d6a3";
$("annualMonths").innerHTML=Array.from({length:12},(_,i)=>{const m=String(i+1).padStart(2,"0");
const items=yearEntries.filter(e=>e.date.slice(5,7)===m);
const balance=items.reduce((sum,e)=>sum+(e.type==="income"?e.amount:-e.amount),0);
return '<article class="annualMonth"><span>'+new Date(year,i,1).toLocaleDateString("pt-BR",{month:"long"})+'</span><strong class="'+(balance<0?"negative":"positive")+'">'+money(balance)+'</strong></article>'}).join("")}

function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

function openEditor(type,item=null){editing=item?item.id:null;$("formTitle").textContent=item?"Editar lançamento":type==="income"?"Nova entrada":"Nova despesa";$("description").value=item?.description||"";$("amount").value=item?.amount??"";$("category").value=item?.category||(type==="income"?"Salário":"Outros");$("date").value=item?item.date:entryDateForShownMonth();$("delete").hidden=!item;$("entryForm").dataset.type=item?.type||type;$("editor").showModal()}

function renderCard(){const key=monthKey(cardShown);$("cardMonth").textContent=cardShown.toLocaleDateString("pt-BR",{month:"long",year:"numeric"});const list=cardEntries.filter(e=>e.date.startsWith(key));const credits=list.filter(e=>e.type==="credit").reduce((sum,e)=>sum+e.amount,0);const purchases=list.filter(e=>e.type==="purchase").reduce((sum,e)=>sum+e.amount,0);const balance=credits-purchases;$("cardBalance").textContent=money(balance);$("cardBalance").style.color=balance<0?"#ff7d85":"#f4f4f5";$("cardCredits").textContent=money(credits);$("cardPurchases").textContent=money(purchases);$("cardCount").textContent=list.length+(list.length===1?" item":" itens");const sorted=[...list].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);$("cardEntries").innerHTML=sorted.length?sorted.map(e=>'<article class="entry"><button data-card-edit="'+e.id+'"><span class="desc">'+escapeHtml(e.description)+'</span><small>'+(e.type==="credit"?"Valor recebido":"Compra")+' · '+new Date(e.date+"T12:00:00").toLocaleDateString("pt-BR")+'</small></button><strong class="'+(e.type==="credit"?"in":"out")+'">'+(e.type==="credit"?"+ ":"− ")+money(e.amount)+'</strong></article>').join():'<div class="empty">Nenhuma movimentação neste mês.<br>Adicione o valor recebido ou registre uma compra.</div>'}

function openCardEditor(type,item=null){cardEditing=item?item.id:null;$("cardFormTitle").textContent=item?"Editar movimentação":type==="credit"?"Adicionar saldo ao cartão":"Registrar compra";$("cardDescription").value=item?.description||"";$("cardAmount").value=item?.amount??"";$("cardDate").value=item?item.date:cardEntryDate();$("deleteCardEntry").hidden=!item;$("cardForm").dataset.type=item?.type||type;$("cardEditor").showModal()}

function saveCard(){localStorage.setItem(CARD_KEY,JSON.stringify(cardEntries));renderCard()}$("closeEditor").addEventListener("click",()=>$("editor").close());function moveShownMonth(amount){shown=moveMonth(shown,amount);render()}function moveHomeShownMonth(amount){homeShown=moveMonth(homeShown,amount);renderHome()}$("prev").onclick=()=>moveShownMonth(-1);$("next").onclick=()=>moveShownMonth(1);$("homeMonthPrev").onclick=()=>moveHomeShownMonth(-1);$("homeMonthNext").onclick=()=>moveHomeShownMonth(1);
function showBible(){ $("mainScreen").hidden=true;$("financeScreen").hidden=true;$("cardScreen").hidden=true;$("annualScreen").hidden=true;$("bibleScreen").hidden=false; }
let swipeStartX=null;
document.addEventListener("touchstart",e=>{if(e.changedTouches.length)swipeStartX=e.changedTouches[0].clientX},{passive:true});
document.addEventListener("touchend",e=>{if(swipeStartX===null||!e.changedTouches.length)return;const delta=e.changedTouches[0].clientX-swipeStartX;swipeStartX=null;if(Math.abs(delta)<90)return;if(!$("mainScreen").hidden&&delta<0)showBible();else if(!$("bibleScreen").hidden&&delta>0)showHome()},{passive:true});

function showFinance(){ $("mainScreen").hidden=true;$("cardScreen").hidden=true;$("bibleScreen").hidden=true;$("annualScreen").hidden=true;$("financeScreen").hidden=false;render() }

function showHome(){ $("financeScreen").hidden=true;$("cardScreen").hidden=true;$("bibleScreen").hidden=true;$("annualScreen").hidden=true;$("mainScreen").hidden=false }
$("homeFinanceOpen").onclick=showFinance;$("financeBack").onclick=showHome;$("homeBibleOpen").onclick=showBible;$("bibleBack").onclick=showHome;
$("homeCardOpen").onclick=()=>{$("mainScreen").hidden=true;$("bibleScreen").hidden=true;$("cardScreen").hidden=false;renderCard()};
$("annualOpen").onclick=()=>{$("mainScreen").hidden=true;$("financeScreen").hidden=true;$("cardScreen").hidden=true;$("bibleScreen").hidden=true;$("annualScreen").hidden=false;renderAnnual()};$("annualBack").onclick=showHome;$("annualYear").onchange=renderAnnual;$("addIncome").onclick=()=>openEditor("income");$("addExpense").onclick=()=>openEditor("expense");$("entries").onclick=e=>{const b=e.target.closest("[data-edit]");if(b){const item=entries.find(x=>x.id===Number(b.dataset.edit));if(item)openEditor(item.type,item)}};$("entryForm").onsubmit=e=>{e.preventDefault();const item={id:editing??Date.now(),type:$("entryForm").dataset.type,description:$("description").value.trim(),amount:Math.round(Number($("amount").value)*100)/100,category:$("category").value,date:$("date").value};if(!item.description||!isValidCalendarDate(item.date)||!Number.isFinite(item.amount)||item.amount<=0)return;if(editing===null)entries.push(item);else entries=entries.map(x=>x.id===editing?item:x);$("editor").close();save()};$("delete").onclick=()=>{if(editing!==null&&confirm("Excluir este lançamento?")){entries=entries.filter(x=>x.id!==editing);$("editor").close();save()}};$("clearMonth").onclick=()=>{const key=monthKey(shown);const count=entries.filter(e=>e.date.startsWith(key)).length;if(!count){alert("Não há lançamentos para limpar neste mês.");return;}if(confirm("Apagar todos os "+count+" lançamentos de "+pad(shown.getMonth()+1)+"/"+shown.getFullYear()+"? Essa ação não pode ser desfeita.")){entries=entries.filter(e=>!e.date.startsWith(key));save();}};$("backup").onclick=()=>{const blob=new Blob([JSON.stringify({app:"Meu Financeiro",version:2,exportedAt:new Date().toISOString(),entries,cardEntries},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="backup-meu-financeiro.json";a.click();URL.revokeObjectURL(a.href)};

function moveCardShownMonth(amount){cardShown=moveMonth(cardShown,amount);renderCard()}$("cardBack").onclick=showHome;$("cardPrev").onclick=()=>moveCardShownMonth(-1);$("cardNext").onclick=()=>moveCardShownMonth(1);$("cardAddCredit").onclick=()=>openCardEditor("credit");$("cardAddPurchase").onclick=()=>openCardEditor("purchase");$("closeCardEditor").onclick=()=>$("cardEditor").close();$("cardEntries").onclick=e=>{const b=e.target.closest("[data-card-edit]");if(b){const item=cardEntries.find(x=>x.id===Number(b.dataset.cardEdit));if(item)openCardEditor(item.type,item)}};$("cardForm").onsubmit=e=>{e.preventDefault();const item={id:cardEditing??Date.now(),type:$("cardForm").dataset.type,description:$("cardDescription").value.trim(),amount:Math.round(Number($("cardAmount").value)*100)/100,date:$("cardDate").value};if(!item.description||!isValidCalendarDate(item.date)||!Number.isFinite(item.amount)||item.amount<=0)return;if(cardEditing===null)cardEntries.push(item);else cardEntries=cardEntries.map(x=>x.id===cardEditing?item:x);$("cardEditor").close();saveCard()};$("deleteCardEntry").onclick=()=>{if(cardEditing!==null&&confirm("Excluir esta movimentação do cartão?")){cardEntries=cardEntries.filter(x=>x.id!==cardEditing);$("cardEditor").close();saveCard()}};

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
