import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import legal from '../../content/legal.json'

const DOCS = [
  { type: 'termos', to: '/termos' },
  { type: 'privacidade', to: '/privacidade' },
  { type: 'cookies', to: '/cookies' },
] as const

export default function LegalPage({ type }: { type: (typeof DOCS)[number]['type'] }) {
  const doc = legal[type]
  return <main className="legal-page legal-full">
    <header>
      <Link to="/" className="legal-brand"><img src="/brand/sphex-symbol-mask.png" alt="" width="28" height="36" />SphexPay</Link>
      <Link to="/"><ArrowLeft /> Voltar</Link>
    </header>
    <article>
      <nav aria-label="Documentos">
        {DOCS.map(item => <Link key={item.type} to={item.to} aria-current={item.type === type ? 'page' : undefined}>{legal[item.type].titulo}</Link>)}
      </nav>
      <h1>{doc.titulo}</h1>
      <p>{doc.resumo}</p>
      <small>Versão de {legal.data}</small>
      {doc.secoes.map(([title, text], index) => <section key={title}><h2>{index + 1}. {title}</h2><p>{text}</p></section>)}
    </article>
  </main>
}
