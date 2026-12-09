import { useEffect, useState } from 'react'

const moeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
})

const dataHora = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short'
})

function formatarData(valor) {
  if (!valor) return '—'
  const data = new Date(valor)
  return Number.isNaN(data.getTime()) ? '—' : dataHora.format(data)
}

function App() {
  const [pagamentos, setPagamentos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function carregarPagamentos() {
      try {
        const resposta = await fetch('/api/pagamentos', {
          signal: controller.signal,
          headers: { Accept: 'application/json' }
        })

        if (!resposta.ok) {
          if (resposta.status === 401) {
            setErro('Faça login como administrador para consultar os pagamentos.')
          } else if (resposta.status === 403) {
            setErro('Apenas administradores podem consultar os pagamentos.')
          } else {
            setErro('Não foi possível carregar os pagamentos.')
          }
          return
        }

        setPagamentos(await resposta.json())
      } catch (error) {
        if (error.name !== 'AbortError') {
          setErro('Não foi possível conectar ao servidor. Verifique se a aplicação principal está em execução.')
        }
      } finally {
        if (!controller.signal.aborted) setCarregando(false)
      }
    }

    carregarPagamentos()
    return () => controller.abort()
  }, [])

  return (
    <main className="page">
      <header className="page-header">
        <div className="brand-mark" aria-hidden="true">✦</div>
        <p className="eyebrow">BARBEARIA · ADMINISTRAÇÃO</p>
        <h1>Pagamentos</h1>
        <p className="subtitle">Consulte todos os pagamentos registrados.</p>
      </header>

      <section className="panel" aria-labelledby="list-title">
        <div className="panel-heading">
          <div>
            <h2 id="list-title">Todos os pagamentos</h2>
            {!carregando && !erro && (
              <p className="record-count">
                {pagamentos.length} {pagamentos.length === 1 ? 'registro' : 'registros'}
              </p>
            )}
          </div>
          <a className="login-link" href="/login">Acessar sistema</a>
        </div>

        {carregando && <p className="message" role="status">Carregando pagamentos…</p>}

        {!carregando && erro && (
          <div className="message error" role="alert">
            <p>{erro}</p>
            {erro.startsWith('Faça login') && <a href="/login">Fazer login</a>}
          </div>
        )}

        {!carregando && !erro && pagamentos.length === 0 && (
          <p className="message">Nenhum pagamento cadastrado.</p>
        )}

        {!carregando && !erro && pagamentos.length > 0 && (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Agendamento</th>
                  <th scope="col">Valor</th>
                  <th scope="col">Método</th>
                  <th scope="col">Status</th>
                  <th scope="col">Data do pagamento</th>
                  <th scope="col">Referência</th>
                </tr>
              </thead>
              <tbody>
                {pagamentos.map(pagamento => (
                  <tr key={pagamento.id}>
                    <td>#{pagamento.id}</td>
                    <td>#{pagamento.agendamentoId}</td>
                    <td>{moeda.format(Number(pagamento.valor))}</td>
                    <td>{pagamento.metodo.replaceAll('_', ' ')}</td>
                    <td><span className={`status status-${pagamento.status}`}>{pagamento.status}</span></td>
                    <td>{formatarData(pagamento.dataPagamento)}</td>
                    <td>{pagamento.referencia || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}

export default App
