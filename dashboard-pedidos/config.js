// Configuração das fontes de dados. Deixe url vazia para usar os dados de demonstração
// ou importe CSV/JSON pelo botão "Importar" na própria dashboard.
// Cada endpoint deve devolver um array JSON (ou {data:[...]}).
window.DASH_CONFIG = {
  sources: {
    pedidos: { url: "", headers: {} }, // Pedidos ELO
    docs360: { url: "", headers: {} }, // 360 ELO (documentos por CNPJ/pedido)
  },
  // Mapeamento: nome_na_sua_API -> nome_interno (ajuste conforme o retorno real)
  map: {
    pedidos: {},
    docs360: {},
  },
  diasAlertaPendente: 3,   // pendente há mais que isso fica amarelo
  diasCriticoPendente: 7,  // vermelho
  diasRpaParado: 10,       // RPA parado há mais que isso é sugerido para cancelar
  refreshSegundos: 0,      // 0 = sem auto-atualização
};
