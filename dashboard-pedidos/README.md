# Dashboard Pedidos ELO (360 ELO)

Site estático publicado na Netlify: https://pedidos-elo-dashboard.netlify.app

Painel de TV da **Filial SVC (São Vicente)**, sem filtros nem interação: as listas giram sozinhas a cada 15 s. Padrão visual ELO, tema muda pela hora (madrugada 0h, manhã 6h, tarde 12h, noite 18h; para testar use `?tema=noite`).

Fonte: API do 360 ELO (`/api/orders?order_step=pending_payment_approval` + detalhe por pedido).
- **Pendentes de aprovação:** pedidos na etapa `pending_payment_approval`.
- **RPA a cancelar/corrigir:** detectado por palavras (cancelar RPA, erro ao emitir, proprietário diferente, etc.) nos motivos, logs e comentários.
- **Reprovados / docs solicitados:** `payment_flow` = Documentos rejeitados / Solicitação de documentos, com o motivo e os documentos já anexados no pedido (os documentos já ficam no próprio pedido do 360).

## Atualização (automática, tudo na Netlify)
- A cada 30 min a função agendada `agendado` dispara `atualizar-background`, que lê o 360 e grava no Netlify Blobs. O site lê de `/api/dados`.
- O botão **Atualizar agora** na dashboard faz o mesmo na hora (cerca de 1 min).
- Credenciais do 360: variáveis de ambiente do site na Netlify (`E360_EMAIL`, `E360_PASS`).
- Redeploy do código: `netlify deploy --prod --dir=dashboard-pedidos --functions=dashboard-pedidos/netlify/functions`.

Credenciais nunca vão no código. O site contém dados operacionais: mantenha o acesso restrito (login Netlify/senha).
