import './authLoading.css'

// Espera da sessão: sem animação de abertura. Só um fundo discreto; o indicador aparece apenas se a
// verificação passar de meio segundo, para não piscar em toda entrada.
export function AuthLoading(){
 return <main className="auth-loading" aria-busy="true">
  <span className="auth-loading-status" role="status"><i aria-hidden="true"/><span className="sr-only">Carregando</span></span>
 </main>
}
