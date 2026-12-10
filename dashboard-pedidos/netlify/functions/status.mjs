import { getStore } from "@netlify/blobs";
export default async () => {
  const status = await getStore("pedidos").get("status", { type: "json" }).catch(() => null);
  return new Response(JSON.stringify(status || {}), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
};
export const config = { path: "/api/status" };
