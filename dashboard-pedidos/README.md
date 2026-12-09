# Dashboard Pedidos ELO (360 ELO)

Site estático publicado na Netlify: https://pedidos-elo-dashboard.netlify.app

Fonte: API do 360 ELO (`/api/orders?order_step=pending_payment_approval` + detalhe por pedido).
- **Pendentes de aprovação:** pedidos na etapa `pending_payment_approval`.
- **RPA a cancelar/corrigir:** detectado por palavras (cancelar RPA, erro ao emitir, proprietário diferente, etc.) nos motivos, logs e comentários.
- **Reprovados / docs solicitados:** `payment_flow` = Documentos rejeitados / Solicitação de documentos, com o motivo e os documentos já anexados no pedido (os documentos já ficam no próprio pedido do 360).

## Atualização
`gerar-dados.mjs` gera `data.json` (sem CPF completo, sem links assinados). O workflow `.github/workflows/dashboard-pedidos.yml` roda a cada 30 min e publica.
Secrets do repositório: `E360_EMAIL`, `E360_PASS`, `NETLIFY_TOKEN`. Manual: `E360_EMAIL=... E360_PASS=... node gerar-dados.mjs`.

Credenciais nunca vão no código. O site contém dados operacionais: mantenha o acesso restrito (login Netlify/senha).
