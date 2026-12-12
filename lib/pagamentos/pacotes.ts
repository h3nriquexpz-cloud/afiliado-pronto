export const PACOTES_CREDITOS = [
  { id: "p100", creditos: 100, preco_centavos: 1990, destaque: false },
  { id: "p300", creditos: 300, preco_centavos: 4990, destaque: true },
  { id: "p800", creditos: 800, preco_centavos: 11990, destaque: false },
] as const;

export type PacoteId = (typeof PACOTES_CREDITOS)[number]["id"];
