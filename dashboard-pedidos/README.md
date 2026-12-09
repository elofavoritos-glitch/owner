# Dashboard Pedidos ELO

Site estático (HTML + JS, sem build). Abra `index.html` ou publique a pasta em Vercel/Netlify/GitHub Pages.

- Dados: edite `config.js` com a URL da API de Pedidos ELO e do 360 ELO, ou use "Importar CSV/JSON".
- Sem fonte configurada, mostra dados de demonstração (rótulo DEMO no topo).
- Se a API exigir token, NÃO coloque no `config.js` (ele é público no site). Use um proxy/função serverless que guarde o token em variável de ambiente.
- Vínculo com o 360: nº do pedido, depois CPF/CNPJ completo, depois raiz do CNPJ (8 dígitos).

Deploy atual: https://pedidos-elo-dashboard.netlify.app (site Netlify `pedidos-elo-dashboard`, conta elofavoritos).
Para atualizar: `netlify deploy --prod --dir dashboard-pedidos` ou arraste a pasta em app.netlify.com/drop.
