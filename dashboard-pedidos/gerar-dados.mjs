// Gera dashboard-pedidos/data.json a partir da API do 360 ELO.
// Uso: E360_EMAIL=... E360_PASS=... node gerar-dados.mjs
// Credenciais SOMENTE por variável de ambiente. O data.json não contém CPF completo nem links assinados.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const B = process.env.E360_BASE || "https://apiv2.elo360.log.br";
const { E360_EMAIL, E360_PASS } = process.env;
if (!E360_EMAIL || !E360_PASS) { console.error("Defina E360_EMAIL e E360_PASS"); process.exit(1); }

let token;
async function req(path, opt = {}, tent = 3) {
  for (let i = 0; i < tent; i++) {
    try {
      const r = await fetch(B + path, { ...opt, headers: { Accept: "application/json", "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) } });
      if (r.status === 401 && i < tent - 1) { await login(); continue; }
      if (!r.ok) throw new Error(`${path} HTTP ${r.status}`);
      return await r.json();
    } catch (e) { if (i === tent - 1) throw e; await new Promise(r => setTimeout(r, 800 * (i + 1))); }
  }
}
async function login() {
  token = undefined;
  const j = await req("/api/token", { method: "POST", body: JSON.stringify({ email: E360_EMAIL, password: E360_PASS }) }, 1);
  token = j.token;
}

const br = s => { // "dd/mm/yyyy hh:mm" -> ISO local
  const m = String(s || "").match(/(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?/);
  return m ? `${m[3]}-${m[2]}-${m[1]}T${m[4] || "00"}:${m[5] || "00"}:00` : null;
};
const maskCpf = c => { c = String(c || "").replace(/\D/g, ""); return c.length === 11 ? `***.${c.slice(3, 6)}.${c.slice(6, 9)}-**` : c ? "***" : ""; };
const limpa = s => String(s || "").replace(/\s+/g, " ").trim();
const redige = s => limpa(s).replace(/\d[\d.\-\/]{9,}\d/g, m => (m.replace(/\D/g, "").length >= 11 ? "[doc ocultado]" : m)); // oculta CPF/CNPJ/chaves numéricas

const DOCS = { rpa: "RPA", nf: "NF", xml: "XML", cte: "CT-e", mdfe: "MDF-e", ciot: "CIOT", gnre: "GNRE", bl: "BL", duimp: "DUIMP", due: "DUE", dta: "DTA", invoice: "Invoice", ci: "CI", packing_list: "Packing list", booking: "Booking", ce: "CE", fispq: "FISPQ", nf_service: "NFS", cte_service: "CT-e serviço", others: "Outros" };
const ESSENCIAIS = ["rpa", "nf", "cte", "mdfe", "ciot"];

function categoriasRpa(txt) {
  const c = [];
  if (/cancel\w*\s+(a\s+|o\s+|da\s+|do\s+)?rpa|rpa\s+cancel/i.test(txt)) c.push("Cancelar RPA");
  if (/erro ao emitir rpa|falha.*rpa|rpa.*(erro|falha)/i.test(txt)) c.push("Erro na emissão/integração");
  if (/propriet[aá]rio.*diferente|diferente.*propriet[aá]rio/i.test(txt)) c.push("Proprietário diferente do RPA");
  if (/documento incorreto.*rpa|rpa.*incorret/i.test(txt)) c.push("Documento incorreto no RPA");
  if (/falta.*dados.*rpa|pix.*(ficha|rpa)|rpa.*pix/i.test(txt)) c.push("Dados faltando (PIX/RPA)");
  if (!c.length && /\brpa\b/i.test(txt)) c.push("Outro (menciona RPA)");
  return c;
}

await login();
const lista = [];
for (let p = 1; ; p++) {
  const j = await req(`/api/orders?order_step=pending_payment_approval&page=${p}`);
  lista.push(...j.orders.data);
  if (p >= j.orders.last_page) break;
}
console.log("pedidos pendentes:", lista.length);

const det = {};
let i = 0;
await Promise.all(Array.from({ length: 20 }, async () => {
  while (i < lista.length) { const o = lista[i++]; det[o.id] = (await req("/api/orders/" + o.id)).order; }
}));

const out = lista.map(l => {
  const d = det[l.id], logs = d.logs || [], com = d.comments || [];
  const entrada = [...logs].reverse().find(x => /para Pendente aprova/i.test(x.description || ""));
  const entradaIso = br(entrada?.started_at) || br(d.updated_at) || br(d.created_at);
  const rejeicoes = logs.filter(x => x.action === "payment_rejected" || x.action === "documents_requested");
  const ult = rejeicoes[rejeicoes.length - 1];
  const motivo = ult ? limpa(ult.description).replace(/^.*?Motivo:\s*/i, "") : "";
  const textoRpa = [...rejeicoes.map(x => x.description), ...com.map(c => c.description), d.observations].filter(Boolean).join(" | ");
  const docs = {};
  for (const k of Object.keys(DOCS)) docs[k] = !!d[k + "_file_path"];
  const fluxo = l.payment_flow?.step?.key || "aguardando_aprovacao";
  const op = d.operation || {};
  return {
    id: l.id, fluxo, fluxo_label: l.payment_flow?.step?.label || "Aguardando aprovação",
    falhas: l.payment_flow?.quantity_of_failed || 0,
    cliente: l.client?.name || "", filial: l.branch?.name || "", programador: l.programmer?.name || "",
    rota: l.nox_route_title || "", container: l.container_number || "", nf_numero: l.nf_number || "", cte_numero: d.cte_number || "",
    oc: d.oc || "", viagem: d.travel_record || "", tipo_frete: l.freight_type || "", servico: l.service_type || "",
    valor_frete: Number(l.freight_value) || 0, valor_nf: Number(l.nf_value) || 0,
    criado_em: br(d.created_at), entrada_aprovacao: entradaIso,
    motorista: op.driver_name || "", cpf_motorista: maskCpf(op.cpf_driver), placa: op.tractor_plate || "",
    reprovacoes: rejeicoes.length, ultimo_motivo: motivo, ultima_reprovacao: br(ult?.started_at), reprovado_por: ult?.user?.name || "",
    ultimo_comentario: redige(com[com.length - 1]?.description || "").slice(0, 400),
    docs, docs_faltando: ESSENCIAIS.filter(k => !docs[k]).map(k => DOCS[k]), docs_presentes: Object.keys(DOCS).filter(k => docs[k]).map(k => DOCS[k]),
    rpa_categorias: categoriasRpa(textoRpa), rpa_texto: redige(textoRpa).slice(0, 500),
  };
});

const dir = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(dir, "data.json"), JSON.stringify({ gerado_em: new Date().toISOString(), total: out.length, pedidos: out }));
console.log("data.json gerado:", out.length);
