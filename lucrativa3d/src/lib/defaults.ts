// Dados iniciais criados no cadastro. Tudo editável pelo usuário.
// Taxas de marketplace mudam com frequência: são só um ponto de partida.
export const DEFAULT_CHANNELS = [
  { name: "Venda direta (Pix/dinheiro)", feePct: 0, fixedFee: 0, sortOrder: 0 },
  { name: "Feira (cartão na maquininha)", feePct: 3.5, fixedFee: 0, sortOrder: 1 },
  { name: "Mercado Livre (Clássico)", feePct: 14, fixedFee: 6.75, sortOrder: 2 },
  { name: "Shopee", feePct: 20, fixedFee: 4, sortOrder: 3 },
];

export const DEFAULT_PRINTER = {
  name: "Minha impressora",
  powerWatts: 120,
  purchasePrice: 2500,
  lifespanHours: 5000,
  maintenancePerHour: 0.3,
};

export const DEFAULT_FILAMENTS = [
  { name: "PLA Básico", material: "PLA", color: "Preto", spoolPrice: 110, spoolWeightG: 1000 },
  { name: "PETG", material: "PETG", color: "Branco", spoolPrice: 120, spoolWeightG: 1000 },
];
