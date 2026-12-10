// A cada 30 min dispara a atualização em segundo plano.
export default async () => {
  await fetch(`${process.env.URL}/.netlify/functions/atualizar-background`, { method: "POST" });
};
export const config = { schedule: "*/30 * * * *" };
