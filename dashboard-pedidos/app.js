(() => {
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const brl = n => (Number(n)||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const dtt = s => { if(!s) return ""; const d=new Date(s); return isNaN(d)?"":d.toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",year:"2-digit",hour:"2-digit",minute:"2-digit"}); };
const norm = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const ALERTA=1, CRITICO=3; // dias na etapa
const tag=(t,c)=>`<span class="tag t-${c}">${esc(t)}</span>`;
const dias = s => s ? Math.max(0,(Date.now()-new Date(s))/864e5) : 0;
const fmtDias = d => d<1 ? Math.round(d*24)+"h" : d.toFixed(1).replace(".",",")+"d";
const sum = (r,k="valor_frete") => r.reduce((a,p)=>a+p[k],0);
const grp=(r,k,val)=>{const m={};r.forEach(p=>{const x=(typeof k==="function"?k(p):p[k])||"—";m[x]=(m[x]||0)+(val?p.valor_frete:1)});return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([a,b])=>[a,b,val?brl(b):b])};
const multi=(r,f)=>{const m={};r.forEach(p=>f(p).forEach(x=>m[x]=(m[x]||0)+1));return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([a,b])=>[a,b,b])};
const faixas=r=>[["< 1 dia",0,1],["1-3 dias",1,3],["3-7 dias",3,7],["7+ dias",7,1e9]].map(([n,a,b])=>{const c=r.filter(p=>p.dias>=a&&p.dias<b).length;return [n,c,c]});
const motivoCurto = p => p.ultimo_motivo ? p.ultimo_motivo.slice(0,40) : "—";
const FLUXO={aguardando_aprovacao:["Aguardando aprovação","mut"],awaiting_payment:["Aguardando pagamento","ok"],document_requested:["Solicitação de documentos","warn"],documents_rejected:["Documentos rejeitados","bad"]};
const fluxoTag=p=>{const f=FLUXO[p.fluxo]||[p.fluxo_label,"mut"];return tag(f[0],f[1])};
const base=[["id","Pedido",p=>"#"+p.id],["cliente","Cliente"],["filial","Filial"],["programador","Programador"],["rota","Rota"],["container","Contêiner"]];
const VIEWS={
 pendentes:{label:"Pendentes de aprovação",rows:()=>D,
  cols:[...base,["fluxo","Situação",fluxoTag],["valor_frete","Frete",p=>brl(p.valor_frete),1],["valor_nf","Valor NF",p=>brl(p.valor_nf),1],["tipo_frete","Tipo frete"],
   ["motorista","Motorista"],["placa","Placa"],["entrada_aprovacao","Entrou na etapa",p=>dtt(p.entrada_aprovacao)],["dias","Tempo parado",p=>tag(fmtDias(p.dias),p.dias>=CRITICO?"bad":p.dias>=ALERTA?"warn":"ok"),1],["reprovacoes","Reprov.",p=>p.reprovacoes||"",1]],
  filtros:["fluxo_label","filial","programador","cliente","tipo_frete"],sort:["dias",-1],
  kpis:r=>[["Pedidos pendentes",r.length],["Valor de frete",brl(sum(r)),"warn"],["Aguardando aprovação",r.filter(p=>p.fluxo==="aguardando_aprovacao").length],["Solicitação de documentos",r.filter(p=>p.fluxo==="document_requested").length,"warn"],["Documentos rejeitados",r.filter(p=>p.fluxo==="documents_rejected").length,"bad"],["Parados ≥"+CRITICO+" dias",r.filter(p=>p.dias>=CRITICO).length,"bad"],["Tempo médio",r.length?fmtDias(r.reduce((a,p)=>a+p.dias,0)/r.length):"-"]],
  charts:r=>[["Situação",grp(r,"fluxo_label")],["Frete pendente por filial",grp(r,"filial",true)],["Tempo parado",faixas(r)],["Pedidos por programador",grp(r,"programador")]]},
 rpa:{label:"RPA a cancelar/corrigir",rows:()=>D.filter(p=>p.rpa_categorias.length),
  cols:[...base.slice(0,4),["fluxo","Situação",fluxoTag],["rpa_categorias","Problema no RPA",p=>p.rpa_categorias.map(c=>tag(c,c==="Cancelar RPA"?"bad":"warn")).join(" "),0,"wrap"],
   ["valor_frete","Frete",p=>brl(p.valor_frete),1],["motorista","Motorista"],["cpf_motorista","CPF"],["dias","Parado",p=>tag(fmtDias(p.dias),p.dias>=CRITICO?"bad":p.dias>=ALERTA?"warn":"ok"),1],
   ["reprovacoes","Reprov.",p=>p.reprovacoes||"",1],["rpa_texto","Contexto (motivos/comentários)",p=>esc(p.rpa_texto),0,"wrap"]],
  filtros:["fluxo_label","filial","programador"],sort:["dias",-1],
  kpis:r=>[["Pedidos com problema de RPA",r.length],["Cancelar RPA (explícito)",r.filter(p=>p.rpa_categorias.includes("Cancelar RPA")).length,"bad"],["Erro de emissão/integração",r.filter(p=>p.rpa_categorias.includes("Erro na emissão/integração")).length,"warn"],["Proprietário diferente",r.filter(p=>p.rpa_categorias.includes("Proprietário diferente do RPA")).length,"warn"],["Frete travado",brl(sum(r)),"warn"],["Reprovados mais de 1x",r.filter(p=>p.reprovacoes>1).length,"bad"]],
  charts:r=>[["Tipo de problema",multi(r,p=>p.rpa_categorias)],["Por filial",grp(r,"filial")],["Por programador",grp(r,"programador")]]},
 reprov:{label:"Reprovados / docs solicitados",rows:()=>D.filter(p=>p.fluxo==="documents_rejected"||p.fluxo==="document_requested"||p.reprovacoes>0),
  cols:[...base.slice(0,4),["fluxo","Situação",fluxoTag],["ultimo_motivo","Motivo da reprovação / solicitação",p=>esc(p.ultimo_motivo||"—"),0,"wrap"],["reprovado_por","Por"],["ultima_reprovacao","Em",p=>dtt(p.ultima_reprovacao)],
   ["reprovacoes","Vezes",p=>p.reprovacoes,1],["valor_frete","Frete",p=>brl(p.valor_frete),1],["docs_presentes","Documentos já no 360",p=>p.docs_presentes.map(d=>tag(d,"ok")).join(" "),0,"wrap"],
   ["docs_faltando","Essenciais faltando",p=>p.docs_faltando.length?p.docs_faltando.map(d=>tag(d,"bad")).join(" "):tag("completo","ok")],["ultimo_comentario","Último comentário",p=>esc(p.ultimo_comentario),0,"wrap"],["dias","Parado",p=>fmtDias(p.dias),1]],
  filtros:["fluxo_label","filial","programador","reprovado_por"],sort:["dias",-1],
  kpis:r=>[["Pedidos reprovados/solicitados",r.length],["Solicitação de documentos",r.filter(p=>p.fluxo==="document_requested").length,"warn"],["Documentos rejeitados",r.filter(p=>p.fluxo==="documents_rejected").length,"bad"],["Reprovados mais de 1x",r.filter(p=>p.reprovacoes>1).length,"bad"],["Com essenciais faltando",r.filter(p=>p.docs_faltando.length).length,"bad"],["Frete travado",brl(sum(r)),"warn"]],
  charts:r=>[["Principais motivos",grp(r,motivoCurto)],["Quem reprova",grp(r,"reprovado_por")],["Por filial",grp(r,"filial")]]},
};
let D=[], tab="pendentes", sortK=null, sortD=1, flt={}, q="", meta={};
async function getData(){
  for(const u of ["/api/dados","data.json"]){ try{ const r=await fetch(u+(u==="data.json"?"?v="+Date.now():"")); if(r.ok) return await r.json(); }catch(e){} }
  throw new Error("sem dados");
}
async function load(){
  try{ const j=await getData();
    meta=j; D=j.pedidos.map(p=>({...p,dias:dias(p.entrada_aprovacao)}));
    $("#fonte").textContent=`360 ELO · ${j.total} pedidos em "Pendente aprovação pagamento" · dados de ${new Date(j.gerado_em).toLocaleString("pt-BR")}`;
  }catch(e){ $("#fonte").textContent="Erro ao carregar dados: "+e.message; D=[]; }
  render();
}
function render(){
  const V=VIEWS[tab], all=V.rows();
  $("#tabs").innerHTML=Object.entries(VIEWS).map(([k,v])=>`<div class="tab ${k===tab?"on":""}" data-t="${k}">${esc(v.label)}<b>${v.rows().length}</b></div>`).join("");
  $("#tabs").onclick=e=>{const t=e.target.closest(".tab");if(t){tab=t.dataset.t;sortK=null;flt={};q="";render()}};
  const opts=k=>[...new Set(all.map(p=>p[k]).filter(Boolean))].sort();
  $("#filters").innerHTML=`<input id="q" placeholder="Buscar pedido, cliente, contêiner, motorista, motivo…" value="${esc(q)}" size="40">`+
    V.filtros.map(k=>`<select data-f="${k}"><option value="">${esc(k.replace(/_label|_/g," "))}: todos</option>${opts(k).map(o=>`<option ${flt[k]===o?"selected":""}>${esc(o)}</option>`).join("")}</select>`).join("");
  $("#q").oninput=e=>{q=e.target.value;body()};
  document.querySelectorAll("[data-f]").forEach(s=>s.onchange=e=>{flt[s.dataset.f]=e.target.value;body()});
  body();
}
function filtered(){
  const V=VIEWS[tab]; let r=V.rows();
  Object.entries(flt).forEach(([k,v])=>{ if(v) r=r.filter(p=>p[k]===v) });
  if(q){const n=norm(q); r=r.filter(p=>norm([p.id,p.cliente,p.container,p.motorista,p.placa,p.ultimo_motivo,p.rpa_texto,p.ultimo_comentario,p.rota,p.nf_numero,p.cte_numero].join(" ")).includes(n))}
  const [dk,dd]=V.sort; const k=sortK||dk, dir=sortK?sortD:dd;
  return r.sort((a,b)=>{const x=a[k],y=b[k];return (typeof x==="number"&&typeof y==="number"?x-y:String(x??"").localeCompare(String(y??""),"pt-BR"))*dir});
}
function body(){
  const V=VIEWS[tab], r=filtered();
  $("#kpis").innerHTML=V.kpis(r).map(([l,v,c])=>`<div class="kpi ${c||""}"><span>${esc(l)}</span><div>${esc(v)}</div></div>`).join("");
  $("#charts").innerHTML=V.charts(r).map(([t,rows])=>{const mx=Math.max(1,...rows.map(x=>x[1]));return `<div class="card"><h3>${esc(t)}</h3>${rows.length?rows.map(([n,v,l])=>`<div class="bar"><em title="${esc(n)}">${esc(n)}</em><i style="width:${Math.round(v/mx*55)+2}%"></i><span>${esc(l)}</span></div>`).join(""):"<small>sem dados</small>"}</div>`}).join("");
  $("#thead").innerHTML="<tr>"+V.cols.map(([k,l,,n])=>`<th class="${n?"num":""}" data-k="${k}">${esc(l)}${(sortK||V.sort[0])===k?((sortK?sortD:V.sort[1])>0?" ▲":" ▼"):""}</th>`).join("")+"</tr>";
  document.querySelectorAll("th[data-k]").forEach(th=>th.onclick=()=>{const k=th.dataset.k;sortD=sortK===k?-sortD:1;sortK=k;body()});
  $("#tbody").innerHTML=r.slice(0,1000).map(p=>"<tr>"+V.cols.map(([k,,f,n,w])=>`<td class="${n?"num":""} ${w||""}">${f?f(p):esc(p[k])}</td>`).join("")+"</tr>").join("")||`<tr><td colspan="${V.cols.length}">Nenhum registro.</td></tr>`;
  $("#foot").textContent=`${r.length} registro(s). "Tempo parado" = desde a última entrada na etapa Pendente aprovação pagamento. Problemas de RPA são detectados por palavras nos motivos de reprovação, logs e comentários do pedido.`;
  window.__rows=r;
}
$("#bCsv").onclick=()=>{ const V=VIEWS[tab], r=window.__rows||[]; const strip=s=>String(s).replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&#39;/g,"'").replace(/&quot;/g,'"');
  const csv=[V.cols.map(c=>c[1]).join(";"),...r.map(p=>V.cols.map(([k,,f])=>`"${strip(f?f(p):(p[k]??"")).replace(/"/g,'""')}"`).join(";"))].join("\n");
  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv"})); a.download=`pedidos-${tab}-${new Date().toISOString().slice(0,10)}.csv`; a.click(); };
$("#bRec").onclick=async()=>{
  const b=$("#bRec"), antes=meta.gerado_em; b.disabled=true; b.textContent="Atualizando… (~1 min)";
  try{ await fetch("/.netlify/functions/atualizar-background",{method:"POST"});
    for(let i=0;i<48;i++){ await new Promise(r=>setTimeout(r,5000)); try{ const j=await (await fetch("/api/dados")).json(); if(j.gerado_em&&j.gerado_em!==antes) break; const st=await (await fetch("/api/status")).json(); if(st.ok===false){ alert("Falha ao atualizar: "+st.erro); break; } }catch(e){} }
  }finally{ b.disabled=false; b.textContent="Atualizar agora"; await load(); } };
load(); setInterval(load,300000);
})();
