/* eslint-disable react-refresh/only-export-components -- mapa de ícones, não componente de página */
// Ícones de navegação do SphexPay (Phosphor): traço arredondado e versão preenchida
// para o item ativo, no espírito dos símbolos do iPhone. Os módulos continuam com
// os ícones de linha (Lucide) dentro do conteúdo.
import type { ComponentType } from "react";
import type { Icon as PhosphorIcon, IconWeight } from "@phosphor-icons/react";
import { HouseIcon } from "@phosphor-icons/react/dist/csr/House";
import { ChartLineUpIcon } from "@phosphor-icons/react/dist/csr/ChartLineUp";
import { ArrowsLeftRightIcon } from "@phosphor-icons/react/dist/csr/ArrowsLeftRight";
import { BroadcastIcon } from "@phosphor-icons/react/dist/csr/Broadcast";
import { RepeatIcon } from "@phosphor-icons/react/dist/csr/Repeat";
import { UsersThreeIcon } from "@phosphor-icons/react/dist/csr/UsersThree";
import { PackageIcon } from "@phosphor-icons/react/dist/csr/Package";
import { CreditCardIcon } from "@phosphor-icons/react/dist/csr/CreditCard";
import { LinkSimpleIcon } from "@phosphor-icons/react/dist/csr/LinkSimple";
import { TicketIcon } from "@phosphor-icons/react/dist/csr/Ticket";
import { TruckIcon } from "@phosphor-icons/react/dist/csr/Truck";
import { WalletIcon } from "@phosphor-icons/react/dist/csr/Wallet";
import { BankIcon } from "@phosphor-icons/react/dist/csr/Bank";
import { ReceiptIcon } from "@phosphor-icons/react/dist/csr/Receipt";
import { PercentIcon } from "@phosphor-icons/react/dist/csr/Percent";
import { VaultIcon } from "@phosphor-icons/react/dist/csr/Vault";
import { PlugsConnectedIcon } from "@phosphor-icons/react/dist/csr/PlugsConnected";
import { GearSixIcon } from "@phosphor-icons/react/dist/csr/GearSix";
import { BellIcon } from "@phosphor-icons/react/dist/csr/Bell";
import { SealCheckIcon } from "@phosphor-icons/react/dist/csr/SealCheck";
import { HandshakeIcon } from "@phosphor-icons/react/dist/csr/Handshake";
import { GiftIcon } from "@phosphor-icons/react/dist/csr/Gift";
import { TrophyIcon } from "@phosphor-icons/react/dist/csr/Trophy";
import { StorefrontIcon } from "@phosphor-icons/react/dist/csr/Storefront";
import { ChatsCircleIcon } from "@phosphor-icons/react/dist/csr/ChatsCircle";
import { QuestionIcon } from "@phosphor-icons/react/dist/csr/Question";
import { SquaresFourIcon } from "@phosphor-icons/react/dist/csr/SquaresFour";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { HandCoinsIcon } from "@phosphor-icons/react/dist/csr/HandCoins";
import { PresentationChartIcon } from "@phosphor-icons/react/dist/csr/PresentationChart";
import { UserCircleIcon } from "@phosphor-icons/react/dist/csr/UserCircle";
import { BuildingsIcon } from "@phosphor-icons/react/dist/csr/Buildings";
import { UsersFourIcon } from "@phosphor-icons/react/dist/csr/UsersFour";
import { DeviceMobileIcon } from "@phosphor-icons/react/dist/csr/DeviceMobile";
import { SpeakerHighIcon } from "@phosphor-icons/react/dist/csr/SpeakerHigh";
import { LockIcon } from "@phosphor-icons/react/dist/csr/Lock";
import { PaletteIcon } from "@phosphor-icons/react/dist/csr/Palette";
import { DatabaseIcon } from "@phosphor-icons/react/dist/csr/Database";
import { PlugIcon } from "@phosphor-icons/react/dist/csr/Plug";
import { LightningIcon } from "@phosphor-icons/react/dist/csr/Lightning";
import { SignOutIcon } from "@phosphor-icons/react/dist/csr/SignOut";
import { SunIcon } from "@phosphor-icons/react/dist/csr/Sun";
import { MoonIcon } from "@phosphor-icons/react/dist/csr/Moon";
import { DesktopIcon } from "@phosphor-icons/react/dist/csr/Desktop";
import { CaretRightIcon } from "@phosphor-icons/react/dist/csr/CaretRight";
import { CaretLeftIcon } from "@phosphor-icons/react/dist/csr/CaretLeft";
import { XIcon } from "@phosphor-icons/react/dist/csr/X";

export type GlyphProps = { size?: number; strokeWidth?: number; className?: string; weight?: IconWeight };
export type Glyph = ComponentType<GlyphProps>;

// Adapta um ícone Phosphor à mesma assinatura usada pelos ícones Lucide no app.
function glyph(Icon: PhosphorIcon, defaultWeight: IconWeight = "regular"): Glyph {
  const Wrapped = ({ size = 20, className, weight }: GlyphProps) => (
    <Icon size={size} weight={weight ?? defaultWeight} className={className} aria-hidden="true" />
  );
  Wrapped.displayName = "Glyph";
  return Wrapped;
}

export const G = {
  home: glyph(HouseIcon),
  overview: glyph(SquaresFourIcon),
  reports: glyph(ChartLineUpIcon),
  sales: glyph(ArrowsLeftRightIcon),
  live: glyph(BroadcastIcon),
  subscriptions: glyph(RepeatIcon),
  customers: glyph(UsersThreeIcon),
  products: glyph(PackageIcon),
  checkout: glyph(CreditCardIcon),
  links: glyph(LinkSimpleIcon),
  coupons: glyph(TicketIcon),
  shipping: glyph(TruckIcon),
  finance: glyph(WalletIcon),
  payouts: glyph(BankIcon),
  charges: glyph(ReceiptIcon),
  fees: glyph(PercentIcon),
  tax: glyph(VaultIcon),
  integrations: glyph(PlugsConnectedIcon),
  settings: glyph(GearSixIcon),
  notifications: glyph(BellIcon),
  verification: glyph(SealCheckIcon),
  affiliates: glyph(HandshakeIcon),
  awards: glyph(GiftIcon),
  competition: glyph(TrophyIcon),
  showcase: glyph(StorefrontIcon),
  social: glyph(ChatsCircleIcon),
  support: glyph(QuestionIcon),
  more: glyph(SquaresFourIcon),
  plus: glyph(PlusIcon, "bold"),
  withdraw: glyph(HandCoinsIcon),
  presentation: glyph(PresentationChartIcon),
  profile: glyph(UserCircleIcon),
  company: glyph(BuildingsIcon),
  team: glyph(UsersFourIcon),
  app: glyph(DeviceMobileIcon),
  sound: glyph(SpeakerHighIcon),
  security: glyph(LockIcon),
  preferences: glyph(PaletteIcon),
  data: glyph(DatabaseIcon),
  plug: glyph(PlugIcon),
  bolt: glyph(LightningIcon),
  signOut: glyph(SignOutIcon),
  sun: glyph(SunIcon),
  moon: glyph(MoonIcon),
  system: glyph(DesktopIcon),
  chevron: glyph(CaretRightIcon, "bold"),
  back: glyph(CaretLeftIcon, "bold"),
  close: glyph(XIcon, "bold"),
} as const;

// Ícone por nome de módulo, como aparecem na barra lateral e no menu "Mais".
export const moduleGlyph: Record<string, Glyph> = {
  "Visão geral": G.overview,
  "Início": G.home,
  "Relatórios": G.reports,
  "Vendas": G.sales,
  "Vendas ao vivo": G.live,
  "Assinaturas": G.subscriptions,
  "Clientes": G.customers,
  "Produtos": G.products,
  "Checkouts": G.checkout,
  "Links de pagamento": G.links,
  "Cupons": G.coupons,
  "Fretes": G.shipping,
  "Financeiro": G.finance,
  "Repasses": G.payouts,
  "Cobranças": G.charges,
  "Taxas": G.fees,
  "Reserva de imposto": G.tax,
  "Integrações": G.integrations,
  "Configurações": G.settings,
  "Notificações": G.notifications,
  "Verificação": G.verification,
  "Afiliados": G.affiliates,
  "Premiações": G.awards,
  "Competição": G.competition,
  "Vitrine": G.showcase,
  "Social": G.social,
  "Suporte": G.support,
};

// Cor de fundo do "ícone de app" de cada módulo no menu Mais e em Configurações.
export const moduleTint: Record<string, string> = {
  "Relatórios": "#5e5ce6",
  "Vendas": "#0080ff",
  "Vendas ao vivo": "#ff375f",
  "Assinaturas": "#30b0c7",
  "Clientes": "#64d2ff",
  "Produtos": "#ff9f0a",
  "Checkouts": "#0080ff",
  "Links de pagamento": "#32ade6",
  "Cupons": "#ff6482",
  "Fretes": "#a2845e",
  "Financeiro": "#34c759",
  "Repasses": "#30d158",
  "Cobranças": "#00c7be",
  "Taxas": "#8e8e93",
  "Reserva de imposto": "#5856d6",
  "Integrações": "#bf5af2",
  "Configurações": "#8e8e93",
  "Notificações": "#ff453a",
  "Verificação": "#0a84ff",
  "Afiliados": "#ff9f0a",
  "Premiações": "#ffd60a",
  "Competição": "#ff9500",
  "Vitrine": "#ac8e68",
  "Social": "#5ac8fa",
  "Suporte": "#636366",
};
