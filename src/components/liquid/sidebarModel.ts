import { ArrowLeftRight, BarChart3, Bell, CircleHelp, CreditCard, Handshake, LayoutDashboard, Link2, Package, Plug, Repeat2, Settings, ShieldCheck, Tag, Ticket, Users, Wallet, type LucideIcon } from "lucide-react";
import type { Transaction } from "./model";
export type SideIcon = LucideIcon | import("react").ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
export type SideEntry = { name: string; icon: SideIcon; children?: SideEntry[] };
export const sideGroups: { label: string; entries: SideEntry[] }[] = [
  { label: "Visão", entries: [{ name: "Visão geral", icon: LayoutDashboard }, { name: "Relatórios", icon: BarChart3 }] },
  { label: "Vendas", entries: [
    { name: "Vendas", icon: ArrowLeftRight, children: [{ name: "Transações", icon: ArrowLeftRight }, { name: "Links de pagamento", icon: Link2 }] },
    { name: "Assinaturas", icon: Repeat2 }, { name: "Clientes", icon: Users },
    { name: "Produtos", icon: Package, children: [{ name: "Checkouts", icon: CreditCard }, { name: "Ofertas", icon: Tag }, { name: "Cupons", icon: Ticket }] },
  ] },
  { label: "Dinheiro", entries: [{ name: "Financeiro", icon: Wallet }, { name: "Repasses", icon: Handshake }, { name: "Reserva de imposto", icon: ShieldCheck }] },
  { label: "Sistema", entries: [{ name: "Integrações", icon: Plug }, { name: "Configurações", icon: Settings }] },
];
export const sideFooter: SideEntry[] = [{ name: "Notificações", icon: Bell }, { name: "Suporte", icon: CircleHelp }];
export const sideEntries = sideGroups.flatMap(group => group.entries);
export const allPages = [...sideEntries.flatMap(entry => [entry, ...(entry.children ?? [])]), ...sideFooter];
export function readSidebarState<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem("spx-liquid-sidebar-" + key); return raw === null ? fallback : JSON.parse(raw) as T; } catch { return fallback; }
}
export function writeSidebarState(key: string, value: unknown) {
  try { localStorage.setItem("spx-liquid-sidebar-" + key, JSON.stringify(value)); } catch { /* preview storage can be disabled */ }
}
export function unreadEvents(rows: Transaction[]): Record<string, string[]> {
  return {
    Vendas: rows.filter(row => row.status === "Aprovada").map(row => row.id),
    Repasses: ["demonstracao-repasse-01", "demonstracao-repasse-02"],
    Assinaturas: ["demonstracao-assinatura-falhou-01"],
  };
}
