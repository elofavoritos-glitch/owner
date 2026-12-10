(() => {
// Dashboard de TV · Dashboard Financeiro Gerencial · Filial SVC (São Vicente). Sem interação: tudo gira sozinho.
const FILIAL = /SVC/i;
const PAGINA_MS = 15000;           // tempo de cada página das listas
const DADOS_MS = 5 * 60e3;         // recarrega dados
const RELOAD_MS = 6 * 3600e3;      // recarrega a página (pega versão nova)
const ALERTA = 3, CRITICO = 7;     // dias parado
const MAX_PAGINAS = 5;             // cada lista gira no máximo 5 páginas (as mais recentes)

const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const qs = new URLSearchParams(location.search);
const brl = n => (Number(n)||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL",maximumFractionDigits:0});
const brlCurto = n => n >= 1e6 ? "R$ " + (n/1e6).toLocaleString("pt-BR",{maximumFractionDigits:2}) + " mi" : n >= 1e3 ? "R$ " + Math.round(n/1e3).toLocaleString("pt-BR") + " mil" : brl(n);
const dias = s => s ? Math.max(0,(Date.now()-new Date(s))/864e5) : 0;
const fmtDias = d => d < 1 ? Math.max(1,Math.round(d*24)) + "h" : Math.floor(d) + "d";
const clsDias = d => d >= CRITICO ? "critico" : d >= ALERTA ? "alerta" : "";
const MIN = new Set(["de","da","do","das","dos","e","em","para","com","a","o"]);
const SIGLAS = /^(S\.?A\.?|ME|EPP|SP|SC|PE|RJ|MG|BR|CNTR|NF|NFS|RPA|CTE|CT-E|PIX|GR|ADTO|DTA)$/i;
const palavra = (w,i) => w.split("/").map((p,k)=> SIGLAS.test(p) ? p.toUpperCase() : (i && !k && MIN.has(p)) ? p : p.charAt(0).toUpperCase()+p.slice(1)).join("/");
const titulo = s => String(s||"").toLowerCase().split(/\s+/).map(palavra).join(" ");
const cliente = s => titulo(String(s||"").replace(/\s*-\s*\d+\s*$/,"").replace(/\b(LTDA|EIRELI|S\/A|S\.A\.?|SA|ME|EPP)\b\.?/gi,"").replace(/\bCOMERCIO\s+E\s+(INDUSTRIA|DISTRIBUICAO)\b/gi,"").replace(/\bDO BRASIL\b/gi,"").replace(/\s{2,}/g," ").trim());
const pessoa = s => { const p = titulo(s).split(" "); return p.length > 2 ? p[0] + " " + p[p.length-1] : p.join(" "); };
const semAcento = s => String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const motivoChave = s => semAcento(s).toUpperCase().replace(/[^A-Z0-9 ]+/g," ").replace(/\b(A|O|AS|OS|DE|DA|DO|NA|NO)\b/g," ").replace(/\s+/g," ").trim().slice(0,60);

// ---------- tema por hora ----------
// Dois temas: dia (06:00–17:59) e ELO noturno (18:00–05:59). Para testar: ?tema=dia ou ?tema=noite
const saudacao = h => h < 6 ? "Boa madrugada" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
function relogio(){
  const d = new Date(), h = d.getHours();
  const tema = ["dia","noite"].includes(qs.get("tema")) ? qs.get("tema") : (h >= 6 && h < 18 ? "dia" : "noite");
  if (document.body.dataset.tema !== tema) document.body.dataset.tema = tema;
  $("#hora").textContent = d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
  $("#data").textContent = d.toLocaleDateString("pt-BR",{weekday:"long",day:"2-digit",month:"long"});
  $("#periodo").textContent = saudacao(h) + ", São Vicente";
  atualizarFonte();
}

// ---------- dados ----------
let D = [], meta = null;
async function getData(){
  for (const u of ["/api/dados","data.json?v="+Date.now()]) { try { const r = await fetch(u,{cache:"no-store"}); if (r.ok) return await r.json(); } catch(e){} }
  throw new Error("sem dados");
}
async function carregar(){
  try {
    const j = await getData(); meta = j;
    D = j.pedidos.filter(p => FILIAL.test(p.filial)).map(p => ({...p, d: dias(p.entrada_aprovacao), dRep: dias(p.ultima_reprovacao || p.entrada_aprovacao)}));
    if (document.fonts) await Promise.all(["700 20px Inter","500 20px Inter","700 20px \"JetBrains Mono\"","500 20px \"JetBrains Mono\""].map(f=>document.fonts.load(f).catch(()=>{})));
    montar();
  } catch(e) { $("#fonte").innerHTML = `<span class="velho">Sem conexão com os dados (${esc(e.message)}). Tentando de novo…</span>`; }
}
function atualizarFonte(){
  if (!meta) return;
  const min = Math.round((Date.now() - new Date(meta.gerado_em)) / 60e3);
  const quando = min < 1 ? "agora" : min < 60 ? `há ${min} min` : `há ${Math.floor(min/60)}h${String(min%60).padStart(2,"0")}`;
  $("#fonte").innerHTML = `Fonte: 360 ELO · etapa Pendente aprovação pagamento · ${min > 75 ? `<span class="velho">atualizado ${quando}</span>` : `atualizado ${quando}`}`;
}

// ---------- montagem ----------
function kpi(rot, val, det, cor, peq){ return `<div class="kpi" style="${cor?`--cor:${cor};--cor-tx:${cor}`:""}"><div class="rot">${esc(rot)}</div><div class="val num ${peq?"peq":""}">${esc(val)}</div><div class="det">${esc(det)}</div></div>`; }
function montar(){
  const aguard = D.filter(p => p.fluxo === "aguardando_aprovacao" || p.fluxo === "awaiting_payment").sort((a,b)=>a.d-b.d);
  const rpa = D.filter(p => p.rpa_categorias.length).sort((a,b)=>a.d-b.d);
  const rep = D.filter(p => p.fluxo === "document_requested" || p.fluxo === "documents_rejected").sort((a,b)=>a.dRep-b.dRep);
  const frete = D.reduce((a,p)=>a+p.valor_frete,0);
  const crit = D.filter(p=>p.d>=CRITICO).length;
  const solic = D.filter(p=>p.fluxo==="document_requested").length, rejei = D.filter(p=>p.fluxo==="documents_rejected").length;
  const cancelar = rpa.filter(p=>p.rpa_categorias.includes("Cancelar RPA")).length;
  const media = D.length ? D.reduce((a,p)=>a+p.d,0)/D.length : 0;
  const pagto = D.filter(p=>p.fluxo==="awaiting_payment").length;

  $("#kpis").innerHTML =
    kpi("Pedidos pendentes", D.length, `${aguard.length - pagto} aguardando${pagto?` · ${pagto} p/ pagamento`:""}`, "var(--destaque)") +
    kpi("Frete pendente", brlCurto(frete), `média de ${fmtDias(media)} parado`, "var(--destaque)", true) +
    kpi(`Parados há ${CRITICO}+ dias`, crit, D.length ? `${Math.round(crit/D.length*100)}% dos pendentes` : "", "var(--critico)") +
    kpi("Docs solicitados", solic, "aguardando envio", "var(--alerta)") +
    kpi("Docs rejeitados", rejei, "precisam de correção", "var(--critico)") +
    kpi("RPA a corrigir", rpa.length, `${cancelar} para cancelar`, "var(--alerta)");

  const diasHtml = d => `<span class="dias num ${clsDias(d)}">${fmtDias(d)}</span>`;
  lista("p-pend", aguard, p => `<div class="item"><span class="ped">#${p.id}</span><span class="nome">${esc(cliente(p.cliente))}</span>${diasHtml(p.d)}
     <div class="linha2"><b>${esc(brl(p.valor_frete))}</b> · ${esc(titulo(p.rota))}${p.fluxo==="awaiting_payment"?' · <span class="tag">aguardando pagamento</span>':""}</div></div>`, "Nenhum pedido aguardando aprovação 🎉");
  lista("p-rpa", rpa, p => `<div class="item"><span class="ped">#${p.id}</span><span class="nome">${p.rpa_categorias.map(c=>`<span class="tag ${c==="Cancelar RPA"?"ver":"ama"}">${esc(c)}</span>`).join("")}</span>${diasHtml(p.d)}
     <div class="linha2"><b>${esc(pessoa(p.motorista) || "Motorista não informado")}</b> · ${esc(cliente(p.cliente))} · ${esc(brl(p.valor_frete))}${p.reprovacoes>1?` · ${p.reprovacoes}x reprovado`:""}</div></div>`, "Nenhum RPA com problema");
  lista("p-rep", rep, p => `<div class="item"><span class="ped">#${p.id}</span><span class="nome">${esc(titulo(p.ultimo_motivo) || "Motivo não informado")}</span>${diasHtml(p.dRep)}
     <div class="linha2"><span class="tag ${p.fluxo==="documents_rejected"?"ver":"ama"}">${p.fluxo==="documents_rejected"?"Rejeitado":"Solicitado"}</span>${esc(cliente(p.cliente))}${p.reprovacoes>1?` · <b>${p.reprovacoes}x</b>`:""}${p.reprovado_por?` · por ${esc(pessoa(p.reprovado_por))}`:""}</div></div>`, "Nenhum pedido reprovado");

  // tempo parado
  const F = [["até 3 dias",0,3,"var(--ok)"],["3 a 7",3,7,"var(--alerta)"],["7 a 15",7,15,"var(--laranja)"],["15 a 30",15,30,"var(--critico)"],["30+ dias",30,1e9,"var(--critico-2)"]].map(([n,a,b,c])=>({n,c,q:D.filter(p=>p.d>=a&&p.d<b).length}));
  $("#aging").innerHTML = `<div class="empilhada">${F.filter(f=>f.q).map(f=>`<div style="flex:${f.q};background:${f.c}">${f.q}</div>`).join("")}</div>
    <div class="legenda">${F.map(f=>`<span><i style="background:${f.c}"></i>${f.n}: <b class="num">${f.q}</b></span>`).join("")}</div>`;
  // motivos
  const m = {}; D.filter(p=>p.ultimo_motivo).forEach(p => { const k = motivoChave(p.ultimo_motivo); (m[k] ||= {q:0,txt:p.ultimo_motivo}).q++; });
  const top = Object.values(m).sort((a,b)=>b.q-a.q).slice(0,3);
  $("#motivos").innerHTML = top.length ? `<div class="mot">${top.map(x=>`<span>${esc(titulo(x.txt))}</span><b>${x.q}</b>`).join("")}</div>` : `<div class="det">Sem reprovações</div>`;
  atualizarFonte();
  iniciarRotacao();
}

// listas paginadas: calcula quantos itens cabem na tela da TV e gira as páginas
const PAINEIS = {};
function lista(id, itens, tpl, vazio){
  const el = $("#"+id), box = el.querySelector(".lista");
  if (!itens.length) { box.innerHTML = `<div class="vazio">${esc(vazio)}</div>`; el.querySelector(".pag").textContent = ""; PAINEIS[id] = null; return; }
  box.innerHTML = itens.map(tpl).join("");
  const fim = box.getBoundingClientRect().bottom - 2; let cabe = 0;
  for (const n of box.children) { if (n.getBoundingClientRect().bottom <= fim) cabe++; else break; }
  cabe = Math.max(1, cabe);
  const pags = Math.min(MAX_PAGINAS, Math.ceil(itens.length / cabe));
  const ant = PAINEIS[id];
  PAINEIS[id] = { el, box, itens, tpl, cabe, pags, pag: ant ? ant.pag % pags : 0 };
  pintar(id);
}
function pintar(id){
  const P = PAINEIS[id]; if (!P) return;
  const fim = () => P.box.getBoundingClientRect().bottom - 2;
  const render = () => { P.box.innerHTML = P.itens.slice(P.pag*P.cabe, (P.pag+1)*P.cabe).map(P.tpl).join(""); };
  render();
  // garante que nenhuma linha fique cortada (fonte carregada depois, TV com outra resolução etc.)
  while (P.cabe > 1 && P.box.lastElementChild && P.box.lastElementChild.getBoundingClientRect().bottom > fim()) {
    P.cabe--; P.pags = Math.min(MAX_PAGINAS, Math.ceil(P.itens.length / P.cabe)); P.pag = Math.min(P.pag, P.pags - 1); render();
  }
  const vis = Math.min(P.itens.length, P.pags * P.cabe);
  P.el.querySelector(".pag").textContent = (vis < P.itens.length ? `${vis} de ${P.itens.length}` : `${P.itens.length}`) + (P.pags > 1 ? ` · ${P.pag+1}/${P.pags}` : "");
}
let timer = null, t0 = 0;
function iniciarRotacao(){
  t0 = performance.now();
  if (timer) return;
  timer = setInterval(() => {
    const f = Math.min(1, (performance.now()-t0)/PAGINA_MS);
    document.querySelectorAll(".barra i").forEach((b,i) => { const P = Object.values(PAINEIS)[i]; b.style.width = P && P.pags > 1 ? (f*100)+"%" : "0"; });
    if (f >= 1) {
      t0 = performance.now();
      for (const [id,P] of Object.entries(PAINEIS)) if (P && P.pags > 1) {
        P.box.classList.add("saindo");
        setTimeout(() => { P.pag = (P.pag+1) % P.pags; pintar(id); P.box.classList.remove("saindo"); }, 500);
      }
    }
  }, 100);
}

relogio(); setInterval(relogio, 15000);
carregar(); setInterval(carregar, DADOS_MS);
setTimeout(() => D.length && montar(), 4000); // remede após as fontes
if (document.fonts) document.fonts.addEventListener("loadingdone", () => D.length && montar());
setTimeout(() => location.reload(), RELOAD_MS);
// ---------- tela cheia ----------
const emTelaCheia = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
async function alternarTelaCheia(){
  try {
    if (emTelaCheia()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else { const el = document.documentElement; await (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: "hide" }); }
  } catch (e) { /* navegador bloqueou: usar F11 */ }
}
function estadoTelaCheia(){
  const on = emTelaCheia();
  $("#txtFull").textContent = on ? "Sair da tela cheia" : "Tela cheia";
  $("#icoFull").setAttribute("d", on ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5");
  mexeu();
}
let ocioso;
function mexeu(){ document.body.classList.remove("ocioso"); clearTimeout(ocioso); ocioso = setTimeout(() => document.body.classList.add("ocioso"), emTelaCheia() ? 3000 : 10000); }
$("#bFull").onclick = alternarTelaCheia;
document.addEventListener("dblclick", alternarTelaCheia);
document.addEventListener("keydown", e => { if (e.key === "f" || e.key === "F") alternarTelaCheia(); });
document.addEventListener("fullscreenchange", estadoTelaCheia);
document.addEventListener("webkitfullscreenchange", estadoTelaCheia);
["mousemove","pointerdown","keydown","touchstart"].forEach(ev => document.addEventListener(ev, mexeu, { passive: true }));
if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) $("#bFull").style.display = "none";
mexeu();

let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => D.length && montar(), 300); });
})();
