import { getStore } from "@netlify/blobs";
export default async () => {
  const store = getStore("pedidos");
  const data = await store.get("data", { type: "text" }).catch(() => null);
  const status = await store.get("status", { type: "json" }).catch(() => null);
  if (!data) return new Response(JSON.stringify({ vazio: true, status }), { status: 404, headers: { "Content-Type": "application/json" } });
  return new Response(data, { headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Status": JSON.stringify(status || {}) } });
};
export const config = { path: "/api/dados" };
