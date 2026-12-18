export type Theme = "system" | "light" | "dark";
export type Transaction = {
  id: string;
  name: string;
  product: string;
  method: "Pix" | "Cartão" | "Boleto";
  amount: number;
  status: "Aprovada" | "Pendente" | "Recusada";
  time: string;
};
export const transactions: Transaction[] = [
  {
    id: "SPX-84219",
    name: "Mariana Costa",
    product: "Plano Scale",
    method: "Pix",
    amount: 1297,
    status: "Aprovada",
    time: "14:32",
  },
  {
    id: "SPX-84218",
    name: "Felipe Martins",
    product: "Mentoria Founders",
    method: "Cartão",
    amount: 2490,
    status: "Aprovada",
    time: "14:28",
  },
  {
    id: "SPX-84217",
    name: "Camila Ribeiro",
    product: "Plano Pro",
    method: "Cartão",
    amount: 199.9,
    status: "Pendente",
    time: "14:21",
  },
  {
    id: "SPX-84216",
    name: "Lucas Almeida",
    product: "Kit Essentials",
    method: "Pix",
    amount: 349.9,
    status: "Aprovada",
    time: "14:16",
  },
  {
    id: "SPX-84215",
    name: "Beatriz Lopes",
    product: "Plano Scale",
    method: "Boleto",
    amount: 1297,
    status: "Recusada",
    time: "14:08",
  },
  {
    id: "SPX-84214",
    name: "Rafael Souza",
    product: "Plano Pro",
    method: "Pix",
    amount: 199.9,
    status: "Aprovada",
    time: "13:59",
  },
];
export const currencyRates = { BRL: 1, USD: 0.19, EUR: 0.17 };
export type Currency = keyof typeof currencyRates;
export const money = (
  value: number,
  currency: Currency = "BRL",
  compact = false,
) => {
  const adjusted = value * currencyRates[currency];
  const format = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
    maximumFractionDigits: compact ? 1 : 2,
    minimumFractionDigits: compact ? 0 : 2,
  });
  if (compact && adjusted >= 1e6) return format.format(adjusted / 1e6) + " mi";
  if (compact && adjusted >= 1e4) return format.format(adjusted / 1e3) + " mil";
  return format.format(adjusted);
};
export const number = (value: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(value);
export const baseSeries = [
  1800000, 2350000, 2800000, 3100000, 3350000, 3940000, 3900000, 4380000,
  4580000, 5050000, 5420000, 6000000,
];
export const series = baseSeries.map(
  (v) => (v * 48234900) / baseSeries.reduce((a, b) => a + b, 0),
);
const prior = series.map((v, i) => v * (0.82 + (i % 3) * 0.04));
export const previous = prior.map(
  (v) => (v * 48234900) / 1.124 / prior.reduce((a, b) => a + b, 0),
);
