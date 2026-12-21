import { lazy,Suspense,useLayoutEffect } from 'react'
import { BrowserRouter,Navigate,Route,Routes,useLocation } from 'react-router-dom'
import { Layout } from './components/Layout'
import Dashboard from './pages/Dashboard'
import { CheckoutPage } from './pages/Operations'
import { PaymentLinksPage } from './features/products/PaymentLinks'
import ProductsHub from './pages/ProductsHub'
import Settings from './pages/Settings'
import NotificationsPage from './pages/Notifications'
import DemoAwareAwards from './pages/DemoAwards'
import ReportsModule from './pages/LiveReports'
import FinancialHub,{ FinancialOverview } from './pages/FinancialHub'
import WithdrawalsSection from './pages/Withdrawals'
import { CustomChargesSection } from './features/finance/CustomChargesSection'
import { FeesSection } from './features/finance/FeesSection'
import { TaxSection } from './features/finance/TaxSection'
import { ShippingRatesPage } from './features/shipping/ShippingRatesPage'
import { CouponCenter } from './features/products/CouponCenter'
import LiveSales from './pages/LiveSales'
import LandingPage from './pages/public/LandingPage'
import LegalPage from './pages/public/LegalPage'
import LoginPage from './pages/auth/LoginPage'
import SignupPage from './pages/auth/SignupPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'
import VerifyEmailPage from './pages/auth/VerifyEmailPage'
import AuthCallbackPage from './pages/auth/AuthCallbackPage'
import OnboardingPage from './pages/onboarding/OnboardingPage'
import Showcase from './pages/Showcase'
import Integrations from './pages/Integrations'
import { ProtectedRoute } from './routes/ProtectedRoute'
import { RequireAAL2 } from './routes/RequireAAL2'
import { PublicOnlyRoute } from './routes/PublicOnlyRoute'
import { SoundProvider } from './providers/SoundProvider'
import CompetitionPage from './pages/Competition'
import { DashboardDataProvider } from './providers/DashboardDataProvider'
import { Loading } from './components/ui'
import DevDashboardPreview from './pages/DevDashboardPreview'
import DevCheckoutPreview from './pages/DevCheckoutPreview'
import DevLiveSalesPreview from './pages/DevLiveSalesPreview'
import DevTransactionsPreview from './pages/DevTransactionsPreview'
import DevProductsPreview from './pages/DevProductsPreview'
import DevCustomersPreview from './pages/DevCustomersPreview'
import DevFinancePreview from './pages/DevFinancePreview'
import DevNotificationsPreview from './pages/DevNotificationsPreview'
import { DevPreviewNavigator } from './components/dev/DevPreviewNavigator'
import DevSettingsPreview from './pages/DevSettingsPreview'
import { useDemoStore } from './store/useDemoStore'
import { syncSystemChrome } from './lib/systemChrome'
import { StripeConnectRedirect } from './components/finance/StripeConnectCard'

// Release and public demonstration are deliberately separate switches.
const liquidReleaseEnabled=import.meta.env.VITE_ENABLE_LIQUID_APP==='true'
const liquidPreviewEnabled=import.meta.env.DEV||(!liquidReleaseEnabled&&import.meta.env.VITE_ENABLE_LIQUID_PREVIEW==='true')
const RealLiquidApp=lazy(()=>import('./components/liquid/RealLiquidApp'))
const liquidAppEnabled=liquidReleaseEnabled||import.meta.env.VITE_ENABLE_LIQUID_PREVIEW==='true'
const LiquidDashboardPreview=lazy(()=>import('./components/liquid/LiquidDashboard'))
const LiveSalesWorld=lazy(()=>import('./pages/LiveSalesWorld'))
const ProductsV2Page=lazy(()=>import('./features/products/ProductsV2').then(m=>({default:m.ProductsV2Page})))
const ProductEditorPage=lazy(()=>import('./features/products/ProductsV2').then(m=>({default:m.ProductEditorPage})))
const MembersProductPage=lazy(()=>import('./features/products/ProductAdvanced').then(m=>({default:m.MembersProductPage})))
const StripePaymentPage=lazy(()=>import('./features/products/StripePaymentPage'))
const ProductCheckoutRedirect=lazy(()=>import('./features/products/ProductCheckoutRedirect'))
const CheckoutBuilderPage=lazy(()=>import('./features/products/CheckoutStudio').then(m=>({default:m.CheckoutBuilderPage})))
const CheckoutPreviewPage=lazy(()=>import('./features/products/CheckoutStudio').then(m=>({default:m.CheckoutPreviewPage})))
const SocialPage=lazy(()=>import('./features/social/SocialPage'))
const AffiliatesPage=lazy(()=>import('./features/affiliates/AffiliatesPage'))
const SubscriptionsPage=lazy(()=>import('./features/subscriptions/SubscriptionsPage'))
const KycPage=lazy(()=>import('./features/kyc/KycPage'))
const AcceptInvitePage=lazy(()=>import('./features/team/AcceptInvitePage'))

function SystemChrome(){
 const {pathname}=useLocation(),theme=useDemoStore(state=>state.theme)
 useLayoutEffect(()=>{
  if(liquidPreviewEnabled&&pathname==='/dev/liquid-preview')return
  syncSystemChrome(pathname,theme)
 },[pathname,theme])
 return null
}

const modules=[['competicao',<CompetitionPage/>],['vendas-ao-vivo',<Suspense fallback={<Loading/>}><LiveSalesWorld/></Suspense>],['vendas',<LiveSales/>],['vendas/:transactionId',<LiveSales/>],['transacoes/*',<NavigateTransactionsAlias/>],['produtos',<ProductsHub><Deferred><ProductsV2Page/></Deferred></ProductsHub>],['produtos/checkout',<ProductsHub><CheckoutPage/></ProductsHub>],['produtos/checkout/:checkoutId',<ProductsHub><CheckoutPage/></ProductsHub>],['produtos/links',<ProductsHub><PaymentLinksPage/></ProductsHub>],['produtos/links/:linkId',<ProductsHub><PaymentLinksPage/></ProductsHub>],['produtos/fretes',<ProductsHub><ShippingRatesPage/></ProductsHub>],['produtos/cupons',<ProductsHub><CouponCenter/></ProductsHub>],['checkout/*',<NavigateOperationsAlias destination="checkout"/>],['links/*',<NavigateOperationsAlias destination="links"/>],['links-de-pagamento/*',<NavigateOperationsAlias destination="links"/>],['vitrine',<Showcase/>],['assinaturas',<Deferred><SubscriptionsPage/></Deferred>],['integracoes',<Integrations/>],['verificacao',<Deferred><KycPage/></Deferred>],['afiliados',<Deferred><AffiliatesPage/></Deferred>],['premiacoes',<DemoAwareAwards/>],['relatorios',<ReportsModule/>],['relatorios/clientes',<ReportsModule/>],['relatorios/carrinhos',<ReportsModule/>],['relatorios/afiliados',<ReportsModule/>],['relatorios/indicacoes',<ReportsModule/>],['clientes/*',<Navigate to="/app/relatorios/clientes" replace/>],['notificacoes',<NotificationsPage/>],['configuracoes',<Settings/>]] as const
export default function App(){return <BrowserRouter><SystemChrome/><Routes>
 {(import.meta.env.DEV||import.meta.env.MODE==='checkout-qa')&&<Route path="/dev/checkout-preview" element={<DevCheckoutPreview/>}/> }
 {import.meta.env.DEV&&<Route path="/dev/workspace-preview" element={<DashboardDataProvider><SoundProvider><Layout navigationRoot="/dev/workspace-preview"/></SoundProvider></DashboardDataProvider>}><Route index element={<Dashboard/>}/>{modules.map(([path,element])=><Route path={path} element={element} key={`workspace-${path}`}/>)}<Route path="financeiro" element={<FinancialHub/>}><Route index element={<FinancialOverview/>}/><Route path="saques" element={<WithdrawalsSection/>}/><Route path="cobrancas" element={<CustomChargesSection/>}/><Route path="taxas" element={<FeesSection/>}/><Route path="impostos" element={<TaxSection/>}/></Route><Route path="social" element={<Deferred><SocialPage/></Deferred>}/></Route>}
 {import.meta.env.DEV&&<Route path="/dev/onboarding-preview" element={<OnboardingPage/>}/>}
 {liquidPreviewEnabled&&<Route path="/dev/liquid-preview" element={<Suspense fallback={<Loading/>}><LiquidDashboardPreview/></Suspense>}/>}
 {import.meta.env.DEV&&<Route path="/dev/dashboard-preview" element={<><DevPreviewNavigator/><DevDashboardPreview/></>}/>}
 {import.meta.env.DEV&&<Route path="/dev/live-sales-preview" element={<><DevPreviewNavigator/><DevLiveSalesPreview/></>}/>}
 {import.meta.env.DEV&&<Route path="/dev/transactions-preview" element={<><DevPreviewNavigator/><DevTransactionsPreview/></>}/>}
 {import.meta.env.DEV&&<Route path="/dev/products-preview" element={<><DevPreviewNavigator/><DevProductsPreview/></>}/>}
 {import.meta.env.DEV&&<Route path="/dev/customers-preview" element={<><DevPreviewNavigator/><DevCustomersPreview/></>}/>}
 {import.meta.env.DEV&&<Route path="/dev/finance-preview" element={<><DevPreviewNavigator/><DevFinancePreview/></>}/>}
 {import.meta.env.DEV&&<Route path="/dev/notifications-preview" element={<><DevPreviewNavigator/><DevNotificationsPreview/></>}/>}
 {import.meta.env.DEV&&<Route path="/dev/settings-preview" element={<><DevPreviewNavigator/><DevSettingsPreview/></>}/>}
 <Route path="/" element={<LandingPage/>}/>
 <Route path="/termos" element={<LegalPage type="termos"/>}/>
 <Route path="/privacidade" element={<LegalPage type="privacidade"/>}/>
 <Route path="/cookies" element={<LegalPage type="cookies"/>}/>
 <Route element={<PublicOnlyRoute/>}><Route path="/entrar" element={<LoginPage/>}/><Route path="/criar-conta" element={<SignupPage/>}/><Route path="/recuperar-senha" element={<ForgotPasswordPage/>}/><Route path="/verificar-email" element={<VerifyEmailPage/>}/></Route>
 <Route path="/nova-senha" element={<ResetPasswordPage/>}/><Route path="/auth/callback" element={<AuthCallbackPage/>}/>
 <Route path="/pay/:checkoutId" element={<Deferred><StripePaymentPage/></Deferred>}/><Route path="/p/:productId" element={<Deferred><ProductCheckoutRedirect/></Deferred>}/><Route element={<ProtectedRoute/>}><Route path="/app/financeiro/stripe/:mode" element={<StripeConnectRedirect/>}/></Route>
 <Route element={<ProtectedRoute/>}><Route path="/onboarding" element={<OnboardingPage/>}/><Route path="/convite/:token" element={<Deferred><AcceptInvitePage/></Deferred>}/><Route path="/app" element={<DashboardDataProvider realOnly={liquidAppEnabled}><SoundProvider>{liquidAppEnabled?<Suspense fallback={<Loading/>}><RealLiquidApp/></Suspense>:<Layout/>}</SoundProvider></DashboardDataProvider>}><Route index element={<Dashboard/>}/>{liquidAppEnabled&&<Route path="apresentacao" element={<Navigate to="/app" replace/>}/>}{modules.filter(([path])=>path!=='integracoes').map(([path,element])=><Route path={path} element={element} key={path}/>)}<Route element={<RequireAAL2/>}><Route path="integracoes" element={<Integrations/>}/></Route><Route path="financeiro" element={<FinancialHub/>}><Route index element={<FinancialOverview/>}/><Route element={<RequireAAL2/>}><Route path="saques" element={<WithdrawalsSection/>}/><Route path="cobrancas" element={<CustomChargesSection/>}/></Route><Route path="taxas" element={<FeesSection/>}/><Route path="impostos" element={<TaxSection/>}/></Route><Route path="saques" element={<Navigate to="/app/financeiro/saques" replace/>}/><Route path="social" element={<Deferred><SocialPage/></Deferred>}/><Route path="social/explore" element={<Deferred><SocialPage/></Deferred>}/><Route path="social/notifications" element={<Deferred><SocialPage/></Deferred>}/><Route path="social/messages" element={<Deferred><SocialPage/></Deferred>}/><Route path="social/saved" element={<Deferred><SocialPage/></Deferred>}/><Route path="social/ranking" element={<Deferred><SocialPage/></Deferred>}/><Route path="social/post/:id" element={<Deferred><SocialPage/></Deferred>}/><Route path="social/:username" element={<Deferred><SocialPage/></Deferred>}/><Route path="social/tag/:tag" element={<Deferred><SocialPage/></Deferred>}/><Route path="produtos/:productId/checkout/:checkoutId/builder" element={<Deferred><CheckoutBuilderPage/></Deferred>}/><Route path="produtos/:productId/checkout/:checkoutId/preview" element={<Deferred><CheckoutPreviewPage/></Deferred>}/><Route path="produtos/:id/:section" element={<Deferred><ProductEditorPage/></Deferred>}/><Route path="members/products/:id" element={<Deferred><MembersProductPage/></Deferred>}/><Route path="products" element={<Navigate to="/app/produtos" replace/>}/><Route path="products/:id/:section" element={<Deferred><ProductEditorPage/></Deferred>}/><Route path="*" element={<Navigate to="/app" replace/>}/></Route>{modules.map(([path])=><Route path={`/${path}`} element={<Navigate to={`/app/${path}`} replace/>} key={`legacy-${path}`}/>)}<Route path="/financeiro" element={<Navigate to="/app/financeiro" replace/>}/><Route path="/saques" element={<Navigate to="/app/financeiro/saques" replace/>}/><Route path="/dashboard/social/*" element={<NavigateSocialAlias/>}/><Route path="/dashboard/products" element={<Navigate to="/app/produtos" replace/>}/><Route path="/dashboard/products/:productId/checkout/:checkoutId/:mode" element={<NavigateProductAlias/>}/><Route path="/dashboard/products/:id/:section" element={<NavigateProductAlias/>}/><Route path="/dashboard/members/products/:id" element={<NavigateMembersAlias/>}/><Route path="/dashboard" element={<Navigate to="/app" replace/>}/><Route path="/visao-geral" element={<Navigate to="/app" replace/>}/></Route>
 <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes></BrowserRouter>}

function NavigateProductAlias(){const path=window.location.pathname.replace('/dashboard/products','/app/produtos');return <Navigate to={path} replace/>}
function NavigateMembersAlias(){const path=window.location.pathname.replace('/dashboard/members','/app/members');return <Navigate to={path} replace/>}
function NavigateSocialAlias(){const path=window.location.pathname.replace('/dashboard/social','/app/social');return <Navigate to={path} replace/>}
function NavigateTransactionsAlias(){const location=useLocation(),suffix=location.pathname.replace(/^\/app\/transacoes/,'');return <Navigate to={`/app/vendas${suffix}${location.search}`} replace/>}
function NavigateOperationsAlias({destination}:{destination:'checkout'|'links'}){const location=useLocation(),suffix=location.pathname.replace(/^\/app\/(?:checkout|links-de-pagamento|links)/,'');return <Navigate to={`/app/produtos/${destination}${suffix}${location.search}`} replace/>}
function Deferred({children}:{children:React.ReactNode}){return <Suspense fallback={<Loading/>}>{children}</Suspense>}


