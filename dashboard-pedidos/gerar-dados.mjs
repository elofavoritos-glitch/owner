// Uso: E360_EMAIL=... E360_PASS=... node gerar-dados.mjs  (gera data.json local)
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { gerar } from "./gerar-lib.mjs";
const r = await gerar({ email: process.env.E360_EMAIL, pass: process.env.E360_PASS, base: process.env.E360_BASE });
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "data.json"), JSON.stringify(r));
console.log("data.json gerado:", r.total);
