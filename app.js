const $=id=>document.getElementById(id);const KEY="meu-financeiro-v1";let entries=JSON.parse(localStorage.getItem(KEY)||"[]");let shown=new Date();let editing=null;const money=n=>Number(n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});const pad=n=>String(n).padStart(2,"0");const iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());const monthKey=d=>d.getFullYear()+"-"+pad(d.getMonth()+1);function save(){localStorage.setItem(KEY,JSON.stringify(entries));render()}function render(){const key=monthKey(shown);$("month").textContent=shown.toLocaleDateString("pt-BR",{month:"long",year:"numeric"});const list=entries.filter(e=>e.date.startsWith(key));const inc=list.filter(e=>e.type==="income").reduce((a,e)=>a+e.amount,0);const out=list.filter(e=>e.type==="expense").reduce((a,e)=>a+e.amount,0);const monthlyBalance=inc-out;const year=shown.getFullYear();const month=shown.getMonth()+1;const annualBalance=entries.filter(e=>{const d=new Date(e.date+"T12:00:00");return d.getFullYear()===year&&d.getMonth()+1<=month}).reduce((total,e)=>total+(e.type==="income"?e.amount:-e.amount),0);$("balance").textContent=money(monthlyBalance);$("balance").style.color=monthlyBalance<0?"#ff7d85":"#f4f4f5";$("annualBalance").textContent=money(annualBalance);$("annualBalance").style.color=annualBalance<0?"#ff7d85":"#62d6a3";$("annualLabel").textContent="Saldo acumulado em "+year+" (janeiro até "+shown.toLocaleDateString("pt-BR",{month:"long"})+")";$("income").textContent=money(inc);$("expense").textContent=money(out);$("count").textContent=list.length+(list.length===1?" item":" itens");const sorted=[...list].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);$("entries").innerHTML=sorted.length?sorted.map(e=>'<article class="entry"><button data-edit="'+e.id+'"><span class="desc">'+escapeHtml(e.description)+'</span><small>'+escapeHtml(e.category)+' · '+new Date(e.date+"T12:00:00").toLocaleDateString("pt-BR")+'</small></button><strong class="'+(e.type==="income"?"in":"out")+'">'+(e.type==="income"?"+ ":"− ")+money(e.amount)+'</strong></article>').join():'<div class="empty">Nenhum lançamento neste mês.<br>Toque em Entrada ou Despesa para começar.</div>'}function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}function openEditor(type,item=null){editing=item?item.id:null;$("formTitle").textContent=item?"Editar lançamento":type==="income"?"Nova entrada":"Nova despesa";$("description").value=item?.description||"";$("amount").value=item?.amount??"";$("category").value=item?.category||(type==="income"?"Salário":"Outros");$("date").value=item?.date||iso(new Date());$("delete").hidden=!item;$("entryForm").dataset.type=item?.type||type;$("editor").showModal()}$("closeEditor").addEventListener("click",function(){$("editor").close();});$("prev").onclick=()=>{shown.setMonth(shown.getMonth()-1);render()};$("next").onclick=()=>{shown.setMonth(shown.getMonth()+1);render()};$("addIncome").onclick=()=>openEditor("income");$("addExpense").onclick=()=>openEditor("expense");$("entries").onclick=e=>{const b=e.target.closest("[data-edit]");if(b){const item=entries.find(x=>x.id===Number(b.dataset.edit));if(item)openEditor(item.type,item)}};$("entryForm").onsubmit=e=>{e.preventDefault();const item={id:editing??Date.now(),type:$("entryForm").dataset.type,description:$("description").value.trim(),amount:Math.round(Number($("amount").value)*100)/100,category:$("category").value,date:$("date").value};if(!item.description||!item.date||!Number.isFinite(item.amount)||item.amount<=0)return;if(editing===null)entries.push(item);else entries=entries.map(x=>x.id===editing?item:x);$("editor").close();save()};$("delete").onclick=()=>{if(editing!==null&&confirm("Excluir este lançamento?")){entries=entries.filter(x=>x.id!==editing);$("editor").close();save()}};$("backup").onclick=()=>{const blob=new Blob([JSON.stringify({app:"Meu Financeiro",version:1,exportedAt:new Date().toISOString(),entries},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="backup-meu-financeiro.json";a.click();URL.revokeObjectURL(a.href)};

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
