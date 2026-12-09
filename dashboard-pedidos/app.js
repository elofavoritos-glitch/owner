(() => {
const CFG = window.DASH_CONFIG;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const brl = n => (Number(n)||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const dt = s => { if(!s) return ""; const [y,m,d]=String(s).slice(0,10).split("-"); return d?`${d}/${m}/${y}`:s; };
const digits = s => String(s ?? "").replace(/\D/g,"");
const norm = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const hoje = () => { const d=new Date(); d.setHours(0,0,0,0); return d; };
const diasDesde = s => { if(!s) return 0; const d=new Date(String(s).slice(0,10)+"T00:00:00"); return Math.max(0,Math.round((hoje()-d)/864e5)); };

// ---------- validação de documentos ----------
function cnpjOk(c){ c=digits(c); if(c.length!==14||/^(\d)\1+$/.test(c)) return false;
  const calc=n=>{let s=0,p=n-7;for(let i=0;i<n;i++){s+=c[i]*p--;if(p<2)p=9}const r=s%11;return r<2?0:11-r};
  return calc(12)==c[12]&&calc(13)==c[13]; }
function cpfOk(c){ c=digits(c); if(c.length!==11||/^(\d)\1+$/.test(c)) return false;
  const calc=n=>{let s=0;for(let i=0;i<n;i++)s+=c[i]*(n+1-i);const r=(s*10)%11;return r===10?0:r};
  return calc(9)==c[9]&&calc(10)==c[10]; }
const docOk = d => { d=digits(d); return d.length===14?cnpjOk(d):d.length===11?cpfOk(d):false; };
const fmtDoc = d => { d=digits(d); return d.length===14?d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,"$1.$2.$3/$4-$5"):d.length===11?d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,"$1.$2.$3-$4"):d; };

// ---------- dados demo (determinísticos) ----------
function demo(){
  let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647; const pick=a=>a[Math.floor(rnd()*a.length)];
  const mkCnpj=base=>{let c=String(base).padStart(12,"0").split("").map(Number);
    for(const n of [12,13]){let s=0,p=n-7;for(let i=0;i<n;i++){s+=c[i]*p--;if(p<2)p=9}const r=s%11;c.push(r<2?0:11-r)}return c.join("")};
  const mkCpf=base=>{let c=String(base).padStart(9,"0").split("").map(Number);
    for(const n of [9,10]){let s=0;for(let i=0;i<n;i++)s+=c[i]*(n+1-i);const r=(s*10)%11;c.push(r===10?0:r)}return c.join("")};
  const forn=["Transportes Alfa","Posto Estrela","Oficina Mecânica Rota","Pneus Brasil","Seguros Horizonte","Peças Diesel Sul","Lavagem Express","Locadora Norte","Despachante Rápido","Contabilidade Prisma"].map((n,i)=>({n,doc:mkCnpj(10000000*(i+1)+1000+(i%3?0:0))}));
  const autonomos=["João da Silva","Maria Souza","Carlos Pereira","Ana Lima","Pedro Alves"].map((n,i)=>({n,doc:mkCpf(123456780+i*7)}));
  const filiais=["Matriz","Curitiba","Joinville","Itajaí","Campinas"], aprovs=["Maurício","André","Jean"], solic=["Fernanda","Ricardo","Bianca","Tiago"];
  const docsTipos=["Nota Fiscal","Contrato","Certidão Negativa","Comprovante de Endereço","CNH","Contrato Social"];
  const dia=n=>{const d=hoje();d.setDate(d.getDate()-n);return d.toISOString().slice(0,10)};
  const pedidos=[]; let n=4000;
  for(let i=0;i<70;i++){
    const rpa=rnd()<0.3, f=rpa?pick(autonomos):pick(forn), st=rnd()<0.5?"PENDENTE":rnd()<0.6?"REPROVADO":rnd()<0.5?"APROVADO":"CANCELADO";
    const em=Math.floor(rnd()*25), valor=Math.round((rpa?400+rnd()*3000:800+rnd()*40000)*100)/100;
    const p={pedido:"PED-"+(n++),fornecedor:f.n,documento:f.doc,filial:pick(filiais),solicitante:pick(solic),aprovador:pick(aprovs),
      valor,emissao:dia(em),vencimento:dia(em-5-Math.floor(rnd()*15)),status:st,tipo:rpa?"RPA":pick(["NF","NF","Boleto","Contrato"]),
      centro_custo:pick(["Frota","Operação","Administrativo","Comercial"]),motivo:"",docs_solicitados:"",data_reprovacao:""};
    if(st==="REPROVADO"){ const k=1+Math.floor(rnd()*3), s=new Set(); while(s.size<k) s.add(pick(docsTipos));
      p.docs_solicitados=[...s].join(";"); p.motivo="Documentação incompleta: "+p.docs_solicitados.replace(/;/g,", "); p.data_reprovacao=dia(Math.max(0,em-1-Math.floor(rnd()*4))); }
    pedidos.push(p);
  }
  // duplicidade proposital de RPA
  const r=pedidos.find(p=>p.tipo==="RPA"&&p.status==="PENDENTE"); if(r) pedidos.push({...r,pedido:"PED-"+(n++),emissao:dia(1)});
  // RPA com CPF inválido
  pedidos.push({pedido:"PED-"+(n++),fornecedor:"Autônomo Teste",documento:"11111111111",filial:"Matriz",solicitante:"Ricardo",aprovador:"Jean",valor:900,emissao:dia(12),vencimento:dia(-3),status:"PENDENTE",tipo:"RPA",centro_custo:"Operação",motivo:"",docs_solicitados:"",data_reprovacao:""});
  const docs=[]; const all=[...forn,...autonomos];
  all.forEach(f=>docsTipos.forEach(t=>{ if(rnd()<0.55) docs.push({documento:f.doc,pedido:"",tipo_documento:t,data:dia(Math.floor(rnd()*90)),url:"#"}); }));
  pedidos.filter(p=>p.status==="REPROVADO"&&rnd()<0.3).forEach(p=>{ const t=p.docs_solicitados.split(";")[0]; docs.push({documento:digits(p.documento).slice(0,8)+"0000"+digits(p.documento).slice(12),pedido:p.pedido,tipo_documento:t,data:dia(1),url:"#"}); });
  return {pedidos,docs360:docs};
}

// ---------- carga ----------
const LS="dash_pedidos_v1";
function parseCsv(txt){ const first=txt.split(/\r?\n/)[0]; const sep=(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?";":",";
  const rows=[]; let cur=[],f="",q=false; for(let i=0;i<txt.length;i++){const c=txt[i];
    if(q){ if(c=='"'&&txt[i+1]=='"'){f+='"';i++} else if(c=='"')q=false; else f+=c }
    else if(c=='"')q=true; else if(c===sep){cur.push(f);f=""} else if(c=="\n"){cur.push(f.replace(/\r$/,""));rows.push(cur);cur=[];f=""} else f+=c }
  if(f||cur.length){cur.push(f);rows.push(cur)}
  const h=rows.shift().map(x=>norm(x).replace(/[^a-z0-9]+/g,"_")); return rows.filter(r=>r.some(x=>x)).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]]))); }
const ALIAS={ pedido:["pedido","numero_pedido","num_pedido","id","codigo"], fornecedor:["fornecedor","razao_social","nome","favorecido"],
  documento:["documento","cnpj","cpf","cnpj_cpf","cpf_cnpj"], filial:["filial","unidade"], solicitante:["solicitante","requisitante","criado_por"],
  aprovador:["aprovador","aprovador_atual","responsavel_aprovacao"], valor:["valor","valor_total","total"], emissao:["emissao","data_emissao","data","criado_em","data_pedido"],
  vencimento:["vencimento","data_vencimento"], status:["status","situacao"], tipo:["tipo","tipo_pedido","modalidade"], centro_custo:["centro_custo","centro_de_custo"],
  motivo:["motivo","motivo_reprovacao","observacao"], docs_solicitados:["docs_solicitados","documentos_solicitados","documentos"], data_reprovacao:["data_reprovacao","reprovado_em"],
  tipo_documento:["tipo_documento","tipo_doc","tipo"], url:["url","link","arquivo"] };
function remap(row,extra){ const o={}; const r={}; for(const k in row) r[norm(k).replace(/[^a-z0-9]+/g,"_")]=row[k];
  for(const k in (extra||{})) if(r[k]!==undefined) r[extra[k]]=r[k];
  for(const k in ALIAS){ const a=ALIAS[k].find(x=>r[x]!==undefined&&r[x]!==""); o[k]=a?r[a]:""; }
  return o; }
const stNorm = s => { s=norm(s); if(/pend|aguard|anali/.test(s)) return "PENDENTE"; if(/reprov|rejeit|recus/.test(s)) return "REPROVADO"; if(/aprov|liber|pago/.test(s)) return "APROVADO"; if(/cancel/.test(s)) return "CANCELADO"; return s.toUpperCase(); };
const num = v => typeof v==="number"?v:Number(String(v).replace(/[^\d,.-]/g,"").replace(/\.(?=\d{3}\b)/g,"").replace(",","."))||0;
const isoDate = v => { v=String(v||"").trim(); const m=v.match(/^(\d{2})\/(\d{2})\/(\d{4})/); return m?`${m[3]}-${m[2]}-${m[1]}`:v.slice(0,10); };
function prep(ped){ return ped.map(r=>({...r,valor:num(r.valor),status:stNorm(r.status),emissao:isoDate(r.emissao),vencimento:isoDate(r.vencimento),data_reprovacao:isoDate(r.data_reprovacao),
  tipo:String(r.tipo||"").toUpperCase(),documento:digits(r.documento)})); }
async function fetchSrc(k){ const s=CFG.sources[k]; if(!s.url) return null;
  const r=await fetch(s.url,{headers:s.headers||{}}); if(!r.ok) throw new Error(k+" HTTP "+r.status);
  const j=await r.json(); const arr=Array.isArray(j)?j:(j.data||j.items||[]); return arr.map(x=>remap(x,CFG.map[k])); }

let D={pedidos:[],docs360:[]}, fonteTxt="";
async function load(){
  const saved=JSON.parse(localStorage.getItem(LS)||"{}"); let p=null,d=null,erros=[];
  try{ p=await fetchSrc("pedidos"); }catch(e){ erros.push(e.message); }
  try{ d=await fetchSrc("docs360"); }catch(e){ erros.push(e.message); }
  const dm=demo(); const partes=[];
  if(p){partes.push("Pedidos: API")} else if(saved.pedidos){p=saved.pedidos;partes.push("Pedidos: importado")} else {p=dm.pedidos;partes.push("Pedidos: DEMO")}
  if(d){partes.push("360: API")} else if(saved.docs360){d=saved.docs360;partes.push("360: importado")} else {d=dm.docs360;partes.push("360: DEMO")}
  D.pedidos=prep(p); D.docs360=d.map(x=>({...x,documento:digits(x.documento),pedido:String(x.pedido||"").trim()}));
  fonteTxt=partes.join(" · ")+(erros.length?" · ⚠ "+erros.join("; "):"")+" · atualizado "+new Date().toLocaleTimeString("pt-BR");
  $("#fonte").textContent=fonteTxt; compute(); render();
}

// ---------- regras ----------
function compute(){
  const ativos=D.pedidos.filter(p=>p.status==="PENDENTE");
  const dupKey=p=>p.documento+"|"+p.valor.toFixed(2);
  const cnt={}; D.pedidos.filter(p=>p.tipo==="RPA"&&p.status==="PENDENTE").forEach(p=>cnt[dupKey(p)]=(cnt[dupKey(p)]||0)+1);
  D.pedidos.forEach(p=>{
    p.dias=diasDesde(p.emissao);
    p.sla=p.dias>=CFG.diasCriticoPendente?"crit":p.dias>=CFG.diasAlertaPendente?"alerta":"ok";
    p.vencido=p.vencimento&&p.vencimento<new Date().toISOString().slice(0,10);
    p.docOk=docOk(p.documento);
    if(p.tipo==="RPA"&&p.status==="PENDENTE"){
      const m=[]; if(cnt[dupKey(p)]>1) m.push("Possível duplicidade (mesmo documento e valor)");
      if(!p.docOk) m.push("CPF/CNPJ inválido");
      if(p.dias>CFG.diasRpaParado) m.push(`Parado há ${p.dias} dias`);
      if(p.vencido) m.push("Vencimento já passou");
      p.rpaMotivos=m;
    }
    if(p.status==="REPROVADO"){
      const req=String(p.docs_solicitados||"").split(/[;|]/).map(s=>s.trim()).filter(Boolean);
      const raiz=p.documento.slice(0,8), res=[], miss=[];
      req.forEach(t=>{ const tn=norm(t);
        const bt=x=>norm(x.tipo_documento)===tn||norm(x.tipo_documento).includes(tn)||tn.includes(norm(x.tipo_documento));
        let hit=D.docs360.find(x=>x.pedido&&x.pedido===p.pedido&&bt(x)), via="Pedido";
        if(!hit&&p.documento){ hit=D.docs360.find(x=>x.documento===p.documento&&bt(x)); via="CNPJ"; }
        if(!hit&&raiz.length===8&&p.documento.length===14){ hit=D.docs360.find(x=>x.documento.length===14&&x.documento.slice(0,8)===raiz&&bt(x)); via="Raiz CNPJ"; }
        if(hit) res.push({tipo:t,via,hit}); else miss.push(t); });
      p.req=req; p.achados=res; p.faltam=miss;
      p.prontidao=!req.length?"Sem documentos informados":miss.length===0?"Pronto para reenviar":res.length?"Parcial":"Sem docs no 360";
      p.dReprov=diasDesde(p.data_reprovacao||p.emissao);
    }
  });
}

// ---------- visões ----------
const tag=(t,c)=>`<span class="tag t-${c}">${esc(t)}</span>`;
const VIEWS={
  pendentes:{ label:"Pendentes de aprovação", rows:()=>D.pedidos.filter(p=>p.status==="PENDENTE"),
    cols:[["pedido","Pedido"],["tipo","Tipo"],["fornecedor","Fornecedor"],["documento","CPF/CNPJ",p=>esc(fmtDoc(p.documento))+(p.docOk?"":" "+tag("inválido","bad"))],["filial","Filial"],["centro_custo","Centro de custo"],
      ["solicitante","Solicitante"],["aprovador","Aprovador"],["valor","Valor",p=>brl(p.valor),1],["emissao","Emissão",p=>dt(p.emissao)],["vencimento","Vencimento",p=>dt(p.vencimento)+(p.vencido?" "+tag("vencido","bad"):"")],
      ["dias","Dias parado",p=>tag(p.dias+"d",p.sla==="crit"?"bad":p.sla==="alerta"?"warn":"ok"),1]],
    filtros:["filial","aprovador","tipo","solicitante","centro_custo"], sort:["dias",-1],
    kpis:r=>[["Pedidos pendentes",r.length],["Valor total",brl(sum(r))],["Críticos (≥"+CFG.diasCriticoPendente+"d)",r.filter(p=>p.sla==="crit").length,"bad"],["Atenção (≥"+CFG.diasAlertaPendente+"d)",r.filter(p=>p.sla==="alerta").length,"warn"],["Vencidos",r.filter(p=>p.vencido).length,"bad"],["Idade média",r.length?(r.reduce((a,p)=>a+p.dias,0)/r.length).toFixed(1)+" d":"-"]],
    charts:r=>[["Valor por aprovador",grp(r,"aprovador",true)],["Quantidade por filial",grp(r,"filial")],["Idade (dias parado)",faixas(r)]] },
  rpa:{ label:"RPA a cancelar", rows:()=>D.pedidos.filter(p=>p.tipo==="RPA"&&p.status==="PENDENTE"),
    cols:[["pedido","Pedido"],["fornecedor","Autônomo"],["documento","CPF",p=>esc(fmtDoc(p.documento))],["filial","Filial"],["solicitante","Solicitante"],["aprovador","Aprovador"],["valor","Valor",p=>brl(p.valor),1],
      ["emissao","Emissão",p=>dt(p.emissao)],["dias","Dias",p=>p.dias+"d",1],["sugestao","Sugestão",p=>p.rpaMotivos.length?tag("Cancelar / revisar","bad"):tag("OK","ok")],["motivos","Motivos",p=>esc(p.rpaMotivos.join(" · ")||"—"),0,"wrap"]],
    filtros:["filial","aprovador","solicitante"], sort:["dias",-1], pre:r=>r,
    kpis:r=>{const c=r.filter(p=>p.rpaMotivos.length);return [["RPAs pendentes",r.length],["Sugeridos p/ cancelar",c.length,"bad"],["Valor a destravar",brl(sum(c)),"warn"],["Possíveis duplicados",r.filter(p=>p.rpaMotivos.some(m=>m.includes("duplic"))).length,"bad"],["CPF inválido",r.filter(p=>!p.docOk).length,"bad"],["Parados >"+CFG.diasRpaParado+"d",r.filter(p=>p.dias>CFG.diasRpaParado).length,"warn"]]},
    charts:r=>[["Motivos de cancelamento",motivos(r)],["RPA por aprovador",grp(r,"aprovador")],["RPA por filial (valor)",grp(r,"filial",true)]],
    extra:{ "sugestao":["", "Somente sugeridos"] } },
  reprov:{ label:"Reprovados · docs no 360", rows:()=>D.pedidos.filter(p=>p.status==="REPROVADO"),
    cols:[["pedido","Pedido"],["fornecedor","Fornecedor"],["documento","CPF/CNPJ",p=>esc(fmtDoc(p.documento))],["filial","Filial"],["solicitante","Solicitante"],["valor","Valor",p=>brl(p.valor),1],
      ["data_reprovacao","Reprovado em",p=>dt(p.data_reprovacao)],["dReprov","Dias",p=>p.dReprov+"d",1],["motivo","Motivo",p=>esc(p.motivo),0,"wrap"],
      ["req","Docs solicitados",p=>p.req.map(esc).join(", ")||"—",0,"wrap"],
      ["achados","Já no 360",p=>p.achados.map(a=>`${tag(a.tipo,"ok")} <small>via ${esc(a.via)}</small>`).join(" ")||"—",0,"wrap"],
      ["faltam","Faltam",p=>p.faltam.map(t=>tag(t,"bad")).join(" ")||"—",0,"wrap"],["prontidao","Situação",p=>tag(p.prontidao,p.prontidao.startsWith("Pronto")?"ok":p.prontidao==="Parcial"?"warn":"bad")]],
    filtros:["filial","solicitante","prontidao"], sort:["dReprov",-1],
    kpis:r=>[["Reprovados",r.length],["Prontos p/ reenviar",r.filter(p=>p.prontidao.startsWith("Pronto")).length,"ok"],["Parciais",r.filter(p=>p.prontidao==="Parcial").length,"warn"],["Sem docs no 360",r.filter(p=>p.prontidao==="Sem docs no 360").length,"bad"],["Valor reprovado",brl(sum(r))],["Docs achados por raiz CNPJ",r.reduce((a,p)=>a+p.achados.filter(x=>x.via==="Raiz CNPJ").length,0),"warn"]],
    charts:r=>[["Situação dos documentos",grp(r,"prontidao")],["Documentos mais solicitados",docsFreq(r)],["Reprovados por filial",grp(r,"filial")]] },
};
function sum(r){return r.reduce((a,p)=>a+p.valor,0)}
function grp(r,k,val){const m={};r.forEach(p=>{const x=p[k]||"—";m[x]=(m[x]||0)+(val?p.valor:1)});return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([a,b])=>[a,b,val?brl(b):b])}
function faixas(r){const f=[["0-2 dias",0,2],["3-6 dias",3,6],["7-14 dias",7,14],["15+ dias",15,9999]];return f.map(([n,a,b])=>{const c=r.filter(p=>p.dias>=a&&p.dias<=b).length;return [n,c,c]})}
function motivos(r){const m={};r.forEach(p=>p.rpaMotivos.forEach(x=>{x=x.replace(/\d+ dias/,"N dias");m[x]=(m[x]||0)+1}));return Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([a,b])=>[a,b,b])}
function docsFreq(r){const m={};r.forEach(p=>p.faltam.forEach(x=>m[x]=(m[x]||0)+1));return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([a,b])=>[a,b,b])}

let tab="pendentes", sortK=null, sortD=1, flt={}, q="";
function render(){
  const V=VIEWS[tab]; const all=V.rows();
  $("#tabs").innerHTML=Object.entries(VIEWS).map(([k,v])=>`<div class="tab ${k===tab?"on":""}" data-t="${k}">${esc(v.label)}<b>${v.rows().length}</b></div>`).join("");
  $("#tabs").onclick=e=>{const t=e.target.closest(".tab");if(t){tab=t.dataset.t;sortK=null;flt={};q="";render()}};
  // filtros
  const opts=k=>[...new Set(all.map(p=>p[k]).filter(Boolean))].sort();
  $("#filters").innerHTML=`<input id="q" placeholder="Buscar pedido, fornecedor, CNPJ…" value="${esc(q)}" size="32">`+
    V.filtros.map(k=>`<select data-f="${k}"><option value="">${esc(k.replace("_"," "))}: todos</option>${opts(k).map(o=>`<option ${flt[k]===o?"selected":""}>${esc(o)}</option>`).join("")}</select>`).join("")+
    (tab==="rpa"?`<label><input type="checkbox" id="soSug" ${flt._sug?"checked":""}> só sugeridos p/ cancelar</label>`:"");
  $("#q").oninput=e=>{q=e.target.value;body()};
  document.querySelectorAll("[data-f]").forEach(s=>s.onchange=e=>{flt[s.dataset.f]=e.target.value;body()});
  if($("#soSug")) $("#soSug").onchange=e=>{flt._sug=e.target.checked;body()};
  body();
}
function filtered(){
  const V=VIEWS[tab]; let r=V.rows();
  Object.entries(flt).forEach(([k,v])=>{ if(k==="_sug"){ if(v) r=r.filter(p=>p.rpaMotivos.length) } else if(v) r=r.filter(p=>p[k]===v) });
  if(q){const n=norm(q), d=digits(q); r=r.filter(p=>norm([p.pedido,p.fornecedor,p.motivo,p.filial,p.solicitante].join(" ")).includes(n)||(d&&p.documento.includes(d)))}
  const [dk,dd]=V.sort; const k=sortK||dk, dir=sortK?sortD:dd;
  return r.sort((a,b)=>{const x=a[k],y=b[k];return (typeof x==="number"&&typeof y==="number"?x-y:String(x??"").localeCompare(String(y??""),"pt-BR"))*dir});
}
function body(){
  const V=VIEWS[tab], r=filtered();
  $("#kpis").innerHTML=V.kpis(r).map(([l,v,c])=>`<div class="kpi ${c||""}"><span>${esc(l)}</span><div>${esc(v)}</div></div>`).join("");
  $("#charts").innerHTML=V.charts(r).map(([t,rows])=>{const mx=Math.max(1,...rows.map(x=>x[1]));return `<div class="card"><h3>${esc(t)}</h3>${rows.length?rows.map(([n,v,l])=>`<div class="bar"><em title="${esc(n)}">${esc(n)}</em><i style="width:${Math.round(v/mx*55)+2}%"></i><span>${esc(l)}</span></div>`).join(""):"<small>sem dados</small>"}</div>`}).join("");
  $("#thead").innerHTML="<tr>"+V.cols.map(([k,l,,n])=>`<th class="${n?"num":""}" data-k="${k}">${esc(l)}${(sortK||V.sort[0])===k?((sortK?sortD:V.sort[1])>0?" ▲":" ▼"):""}</th>`).join("")+"</tr>";
  document.querySelectorAll("th[data-k]").forEach(th=>th.onclick=()=>{const k=th.dataset.k;sortD=sortK===k?-sortD:1;sortK=k;body()});
  $("#tbody").innerHTML=r.map(p=>"<tr>"+V.cols.map(([k,,f,n,w])=>`<td class="${n?"num":""} ${w||""}">${f?f(p):esc(p[k])}</td>`).join("")+"</tr>").join("")||`<tr><td colspan="${V.cols.length}">Nenhum registro.</td></tr>`;
  $("#foot").textContent=`${r.length} registro(s). Vínculo com o 360: 1º por nº do pedido, 2º por CPF/CNPJ completo, 3º por raiz do CNPJ (8 dígitos, outras filiais do mesmo fornecedor).`;
  window.__rows=r;
}
// exportar
$("#bCsv").onclick=()=>{ const V=VIEWS[tab], r=window.__rows||[]; const strip=s=>String(s).replace(/<[^>]+>/g,"").replace(/&amp;/g,"&");
  const csv=[V.cols.map(c=>c[1]).join(";"),...r.map(p=>V.cols.map(([k,,f])=>`"${strip(f?f(p):(p[k]??"")).replace(/"/g,'""')}"`).join(";"))].join("\n");
  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv"})); a.download=`pedidos-${tab}-${new Date().toISOString().slice(0,10)}.csv`; a.click(); };
$("#bRec").onclick=load;
$("#bImp").onclick=()=>{ $("#impHelp").textContent=$("#impTipo").value==="pedidos"?"Colunas: pedido, fornecedor, cnpj, filial, solicitante, aprovador, valor, emissao, vencimento, status, tipo, motivo, docs_solicitados…":"Colunas: cnpj, pedido (opcional), tipo_documento, data, url"; $("#dlg").showModal(); };
$("#impTipo").onchange=()=>$("#bImp").onclick();
$("#impFechar").onclick=()=>$("#dlg").close();
$("#impReset").onclick=()=>{localStorage.removeItem(LS);$("#dlg").close();load()};
$("#impFile").onchange=async e=>{ const f=e.target.files[0]; if(!f) return; const t=await f.text();
  let arr; try{ arr=f.name.endsWith(".json")?(j=>Array.isArray(j)?j:(j.data||[]))(JSON.parse(t)):parseCsv(t); }catch(err){alert("Arquivo inválido: "+err.message);return}
  const saved=JSON.parse(localStorage.getItem(LS)||"{}"); saved[$("#impTipo").value]=arr.map(x=>remap(x,CFG.map[$("#impTipo").value]));
  localStorage.setItem(LS,JSON.stringify(saved)); e.target.value=""; $("#dlg").close(); load(); };
load();
if(CFG.refreshSegundos>0) setInterval(load,CFG.refreshSegundos*1000);
})();
