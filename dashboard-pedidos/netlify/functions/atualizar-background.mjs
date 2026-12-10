// Função em segundo plano (até 15 min): gera os dados a partir do 360 ELO e guarda no Netlify Blobs.
import { getStore } from "@netlify/blobs";
import { gerar } from "../../gerar-lib.mjs";

export default async () => {
  const store = getStore("pedidos");
  const atual = await store.get("data", { type: "json" }).catch(() => null);
  const status = await store.get("status", { type: "json" }).catch(() => null);
  // evita disparos repetidos: ignora se já há atualização rodando (<5 min) ou dado gerado há <60 s
  if (status?.rodando && Date.now() - status.inicio < 5 * 60e3) return;
  if (atual && Date.now() - new Date(atual.gerado_em) < 60e3) return;
  await store.setJSON("status", { rodando: true, inicio: Date.now() });
  try {
    const r = await gerar({ email: process.env.E360_EMAIL, pass: process.env.E360_PASS });
    await store.setJSON("data", r);
    await store.setJSON("status", { rodando: false, ok: true, fim: Date.now() });
  } catch (e) {
    await store.setJSON("status", { rodando: false, ok: false, erro: String(e.message || e), fim: Date.now() });
  }
};
