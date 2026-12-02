const path = require('path')
const express = require('express')
const { engine } = require('express-handlebars')
const { Op } = require('sequelize')
const {
    sequelize,
    Cliente,
    Profissional,
    Servico,
    Categoria,
    Agendamento,
    Pagamento,
    Avaliacao
} = require('./models')

const app = express()

app.engine('handlebars', engine({
    helpers: {
        eq: (a, b) => String(a) === String(b),
        dateTimeLocal: value => value ? new Date(value).toISOString().slice(0, 16) : ''
    }
}))
app.set('view engine', 'handlebars')
app.set('views', path.join(__dirname, 'views'))
app.use(express.urlencoded({ extended: true }))
app.use(express.json())

app.get('/', (req, res) => res.render('home', { title: 'Início' }))

app.get('/clientes', async (req, res) => {
    const clientes = await Cliente.findAll({ order: [['nome', 'ASC']] })
    res.render('clientes/listagem', {
        clientes: clientes.map(cliente => cliente.get({ plain: true })),
        title: 'Clientes'
    })
})

app.get('/clientes/novo', (req, res) => res.render('clientes/formulario', {
    cliente: null,
    formAction: '/clientes',
    title: 'Clientes'
}))

app.post('/clientes', async (req, res) => {
    await Cliente.create({
        nome: req.body.nome,
        email: req.body.email || null,
        telefone: req.body.telefone,
        cpf: req.body.cpf || null,
        dataNascimento: req.body.dataNascimento || null
    })
    res.redirect('/clientes')
})

app.get('/clientes/:id', async (req, res) => {
    const cliente = await Cliente.findByPk(req.params.id)
    if (!cliente) return res.sendStatus(404)
    res.render('clientes/detalhe', {
        cliente: cliente.get({ plain: true }),
        title: 'Clientes'
    })
})

app.get('/clientes/:id/editar', async (req, res) => {
    const cliente = await Cliente.findByPk(req.params.id)
    if (!cliente) return res.sendStatus(404)
    res.render('clientes/formulario', {
        cliente: cliente.get({ plain: true }),
        formAction: `/clientes/${cliente.id}`,
        title: 'Clientes'
    })
})

app.post('/clientes/:id', async (req, res) => {
    const cliente = await Cliente.findByPk(req.params.id)
    if (!cliente) return res.sendStatus(404)
    await cliente.update({
        nome: req.body.nome,
        email: req.body.email || null,
        telefone: req.body.telefone,
        cpf: req.body.cpf || null,
        dataNascimento: req.body.dataNascimento || null
    })
    res.redirect('/clientes')
})

app.post('/clientes/:id/excluir', async (req, res) => {
    const cliente = await Cliente.findByPk(req.params.id)
    if (!cliente) return res.sendStatus(404)
    await cliente.destroy()
    res.redirect('/clientes')
})

app.get('/profissionais', async (req, res) => {
    const profissionais = await Profissional.findAll({ order: [['nome', 'ASC']] })
    res.render('profissionais/listagem', {
        profissionais: profissionais.map(profissional => profissional.get({ plain: true })),
        title: 'Profissionais'
    })
})

app.get('/profissionais/novo', (req, res) => res.render('profissionais/formulario', {
    profissional: null,
    formAction: '/profissionais',
    title: 'Profissionais'
}))

app.post('/profissionais', async (req, res) => {
    await Profissional.create({
        nome: req.body.nome,
        email: req.body.email || null,
        telefone: req.body.telefone,
        especialidade: req.body.especialidade || null
    })
    res.redirect('/profissionais')
})

app.get('/profissionais/:id', async (req, res) => {
    const profissional = await Profissional.findByPk(req.params.id)
    if (!profissional) return res.sendStatus(404)
    res.render('profissionais/detalhe', {
        profissional: profissional.get({ plain: true }),
        title: 'Profissionais'
    })
})

app.get('/profissionais/:id/editar', async (req, res) => {
    const profissional = await Profissional.findByPk(req.params.id)
    if (!profissional) return res.sendStatus(404)
    res.render('profissionais/formulario', {
        profissional: profissional.get({ plain: true }),
        formAction: `/profissionais/${profissional.id}`,
        title: 'Profissionais'
    })
})

app.post('/profissionais/:id', async (req, res) => {
    const profissional = await Profissional.findByPk(req.params.id)
    if (!profissional) return res.sendStatus(404)
    await profissional.update({
        nome: req.body.nome,
        email: req.body.email || null,
        telefone: req.body.telefone,
        especialidade: req.body.especialidade || null
    })
    res.redirect('/profissionais')
})

app.post('/profissionais/:id/excluir', async (req, res) => {
    const profissional = await Profissional.findByPk(req.params.id)
    if (!profissional) return res.sendStatus(404)
    await profissional.destroy()
    res.redirect('/profissionais')
})

app.get('/categorias', async (req, res) => {
    const categorias = await Categoria.findAll({ order: [['nome', 'ASC']] })
    res.render('categorias/listagem', {
        categorias: categorias.map(categoria => categoria.get({ plain: true })),
        title: 'Categorias'
    })
})

app.get('/categorias/novo', (req, res) => res.render('categorias/formulario', {
    categoria: null,
    formAction: '/categorias',
    title: 'Categorias'
}))

app.post('/categorias', async (req, res) => {
    await Categoria.create({ nome: req.body.nome, descricao: req.body.descricao })
    res.redirect('/categorias')
})

app.get('/categorias/:id/editar', async (req, res) => {
    const categoria = await Categoria.findByPk(req.params.id)
    if (!categoria) return res.sendStatus(404)
    res.render('categorias/formulario', {
        categoria: categoria.get({ plain: true }),
        formAction: `/categorias/${categoria.id}`,
        title: 'Categorias'
    })
})

app.post('/categorias/:id', async (req, res) => {
    const categoria = await Categoria.findByPk(req.params.id)
    if (!categoria) return res.sendStatus(404)
    await categoria.update({ nome: req.body.nome, descricao: req.body.descricao })
    res.redirect('/categorias')
})

app.post('/categorias/:id/excluir', async (req, res) => {
    const categoria = await Categoria.findByPk(req.params.id)
    if (!categoria) return res.sendStatus(404)
    await categoria.destroy()
    res.redirect('/categorias')
})

app.get('/servicos', async (req, res) => {
    const servicos = await Servico.findAll({
        include: Categoria,
        order: [['nome', 'ASC']]
    })
    res.render('servicos/listagem', {
        servicos: servicos.map(servico => servico.get({ plain: true })),
        title: 'Serviços'
    })
})

app.get('/servicos/novo', async (req, res) => {
    const categorias = await Categoria.findAll({ where: { ativo: true }, order: [['nome', 'ASC']] })
    res.render('servicos/formulario', {
        servico: null,
        categorias: categorias.map(categoria => categoria.get({ plain: true })),
        formAction: '/servicos',
        title: 'Serviços'
    })
})

app.post('/servicos', async (req, res) => {
    await Servico.create({
        nome: req.body.nome,
        descricao: req.body.descricao,
        preco: req.body.preco,
        duracaoMinutos: req.body.duracaoMinutos,
        categoriaId: req.body.categoriaId
    })
    res.redirect('/servicos')
})

app.get('/servicos/:id/editar', async (req, res) => {
    const servico = await Servico.findByPk(req.params.id)
    if (!servico) return res.sendStatus(404)
    const categorias = await Categoria.findAll({ where: { ativo: true }, order: [['nome', 'ASC']] })
    res.render('servicos/formulario', {
        servico: servico.get({ plain: true }),
        categorias: categorias.map(categoria => categoria.get({ plain: true })),
        formAction: `/servicos/${servico.id}`,
        title: 'Serviços'
    })
})

app.post('/servicos/:id', async (req, res) => {
    const servico = await Servico.findByPk(req.params.id)
    if (!servico) return res.sendStatus(404)
    await servico.update({
        nome: req.body.nome,
        descricao: req.body.descricao,
        preco: req.body.preco,
        duracaoMinutos: req.body.duracaoMinutos,
        categoriaId: req.body.categoriaId
    })
    res.redirect('/servicos')
})

app.post('/servicos/:id/excluir', async (req, res) => {
    const servico = await Servico.findByPk(req.params.id)
    if (!servico) return res.sendStatus(404)
    await servico.destroy()
    res.redirect('/servicos')
})

app.get('/agendamentos', async (req, res) => {
    const agendamentos = await Agendamento.findAll({
        include: [Cliente, Profissional, Servico],
        order: [['dataHora', 'ASC']]
    })
    res.render('agendamentos/listagem', {
        agendamentos: agendamentos.map(agendamento => agendamento.get({ plain: true })),
        title: 'Agendamentos'
    })
})

app.get('/agendamentos/agenda', async (req, res) => {
    const inicio = new Date()
    inicio.setHours(0, 0, 0, 0)
    const fim = new Date(inicio)
    fim.setDate(fim.getDate() + 1)
    const agendamentos = await Agendamento.findAll({
        where: { dataHora: { [Op.gte]: inicio, [Op.lt]: fim } },
        include: [Cliente, Profissional, Servico],
        order: [['dataHora', 'ASC']]
    })
    res.render('agendamentos/agenda', {
        agendamentos: agendamentos.map(agendamento => agendamento.get({ plain: true })),
        title: 'Agenda do dia'
    })
})

app.get('/agendamentos/novo', async (req, res) => {
    const [clientes, profissionais, servicos] = await Promise.all([
        Cliente.findAll({ where: { ativo: true }, order: [['nome', 'ASC']] }),
        Profissional.findAll({ where: { ativo: true }, order: [['nome', 'ASC']] }),
        Servico.findAll({ where: { ativo: true }, order: [['nome', 'ASC']] })
    ])
    res.render('agendamentos/formulario', {
        agendamento: null,
        clientes: clientes.map(cliente => cliente.get({ plain: true })),
        profissionais: profissionais.map(profissional => profissional.get({ plain: true })),
        servicos: servicos.map(servico => servico.get({ plain: true })),
        formAction: '/agendamentos',
        title: 'Agendamentos'
    })
})

app.post('/agendamentos', async (req, res) => {
    await Agendamento.create({
        dataHora: req.body.dataHora,
        clienteId: req.body.clienteId,
        profissionalId: req.body.profissionalId,
        servicoId: req.body.servicoId,
        status: req.body.status || 'agendado',
        observacoes: req.body.observacoes
    })
    res.redirect('/agendamentos')
})

app.get('/agendamentos/:id/editar', async (req, res) => {
    const agendamento = await Agendamento.findByPk(req.params.id)
    if (!agendamento) return res.sendStatus(404)
    const [clientes, profissionais, servicos] = await Promise.all([
        Cliente.findAll({ where: { ativo: true }, order: [['nome', 'ASC']] }),
        Profissional.findAll({ where: { ativo: true }, order: [['nome', 'ASC']] }),
        Servico.findAll({ where: { ativo: true }, order: [['nome', 'ASC']] })
    ])
    res.render('agendamentos/formulario', {
        agendamento: agendamento.get({ plain: true }),
        clientes: clientes.map(cliente => cliente.get({ plain: true })),
        profissionais: profissionais.map(profissional => profissional.get({ plain: true })),
        servicos: servicos.map(servico => servico.get({ plain: true })),
        formAction: `/agendamentos/${agendamento.id}`,
        title: 'Agendamentos'
    })
})

app.post('/agendamentos/:id', async (req, res) => {
    const agendamento = await Agendamento.findByPk(req.params.id)
    if (!agendamento) return res.sendStatus(404)
    await agendamento.update({
        dataHora: req.body.dataHora,
        clienteId: req.body.clienteId,
        profissionalId: req.body.profissionalId,
        servicoId: req.body.servicoId,
        status: req.body.status,
        observacoes: req.body.observacoes
    })
    res.redirect('/agendamentos')
})

app.post('/agendamentos/:id/excluir', async (req, res) => {
    const agendamento = await Agendamento.findByPk(req.params.id)
    if (!agendamento) return res.sendStatus(404)
    await agendamento.destroy()
    res.redirect('/agendamentos')
})

app.get('/pagamentos', async (req, res) => {
    const pagamentos = await Pagamento.findAll({ order: [['id', 'DESC']] })
    res.render('pagamentos/listagem', {
        pagamentos: pagamentos.map(pagamento => pagamento.get({ plain: true })),
        title: 'Pagamentos'
    })
})

app.get('/pagamentos/novo', async (req, res) => {
    const agendamentos = await Agendamento.findAll({ order: [['dataHora', 'DESC']] })
    res.render('pagamentos/formulario', {
        pagamento: null,
        agendamentos: agendamentos.map(agendamento => agendamento.get({ plain: true })),
        formAction: '/pagamentos',
        title: 'Pagamentos'
    })
})

app.post('/pagamentos', async (req, res) => {
    await Pagamento.create({
        agendamentoId: req.body.agendamentoId,
        valor: req.body.valor,
        metodo: req.body.metodo,
        status: req.body.status || 'pendente',
        dataPagamento: req.body.dataPagamento || null,
        referencia: req.body.referencia || null
    })
    res.redirect('/pagamentos')
})

app.get('/pagamentos/:id/editar', async (req, res) => {
    const pagamento = await Pagamento.findByPk(req.params.id)
    if (!pagamento) return res.sendStatus(404)
    const agendamentos = await Agendamento.findAll({ order: [['dataHora', 'DESC']] })
    res.render('pagamentos/formulario', {
        pagamento: pagamento.get({ plain: true }),
        agendamentos: agendamentos.map(agendamento => agendamento.get({ plain: true })),
        formAction: `/pagamentos/${pagamento.id}`,
        title: 'Pagamentos'
    })
})

app.post('/pagamentos/:id', async (req, res) => {
    const pagamento = await Pagamento.findByPk(req.params.id)
    if (!pagamento) return res.sendStatus(404)
    await pagamento.update({
        agendamentoId: req.body.agendamentoId,
        valor: req.body.valor,
        metodo: req.body.metodo,
        status: req.body.status,
        dataPagamento: req.body.dataPagamento || null,
        referencia: req.body.referencia || null
    })
    res.redirect('/pagamentos')
})

app.post('/pagamentos/:id/excluir', async (req, res) => {
    const pagamento = await Pagamento.findByPk(req.params.id)
    if (!pagamento) return res.sendStatus(404)
    await pagamento.destroy()
    res.redirect('/pagamentos')
})

app.get('/avaliacoes', async (req, res) => {
    const avaliacoes = await Avaliacao.findAll({ order: [['id', 'DESC']] })
    res.render('avaliacoes/listagem', {
        avaliacoes: avaliacoes.map(avaliacao => avaliacao.get({ plain: true })),
        title: 'Avaliações'
    })
})

app.get('/avaliacoes/novo', async (req, res) => {
    const agendamentos = await Agendamento.findAll({ order: [['dataHora', 'DESC']] })
    res.render('avaliacoes/formulario', {
        avaliacao: null,
        agendamentos: agendamentos.map(agendamento => agendamento.get({ plain: true })),
        formAction: '/avaliacoes',
        title: 'Avaliações'
    })
})

app.post('/avaliacoes', async (req, res) => {
    await Avaliacao.create({
        agendamentoId: req.body.agendamentoId,
        nota: req.body.nota,
        comentario: req.body.comentario
    })
    res.redirect('/avaliacoes')
})

app.get('/avaliacoes/:id/editar', async (req, res) => {
    const avaliacao = await Avaliacao.findByPk(req.params.id)
    if (!avaliacao) return res.sendStatus(404)
    const agendamentos = await Agendamento.findAll({ order: [['dataHora', 'DESC']] })
    res.render('avaliacoes/formulario', {
        avaliacao: avaliacao.get({ plain: true }),
        agendamentos: agendamentos.map(agendamento => agendamento.get({ plain: true })),
        formAction: `/avaliacoes/${avaliacao.id}`,
        title: 'Avaliações'
    })
})

app.post('/avaliacoes/:id', async (req, res) => {
    const avaliacao = await Avaliacao.findByPk(req.params.id)
    if (!avaliacao) return res.sendStatus(404)
    await avaliacao.update({
        agendamentoId: req.body.agendamentoId,
        nota: req.body.nota,
        comentario: req.body.comentario
    })
    res.redirect('/avaliacoes')
})

app.post('/avaliacoes/:id/excluir', async (req, res) => {
    const avaliacao = await Avaliacao.findByPk(req.params.id)
    if (!avaliacao) return res.sendStatus(404)
    await avaliacao.destroy()
    res.redirect('/avaliacoes')
})

app.use((req, res) => res.status(404).send('Página não encontrada.'))
app.use((error, req, res, next) => {
    console.error(error)
    const status = error.name.startsWith('Sequelize') ? 400 : 500
    res.status(status).type('text').send(status === 400 ? error.message : 'Erro interno do servidor.')
})

if (require.main === module) {
    sequelize.sync()
        .then(() => app.listen(process.env.PORT || 3000, () => {
            console.log(`Barbearia disponível em http://localhost:${process.env.PORT || 3000}`)
        }))
        .catch(error => {
            console.error('Não foi possível iniciar a aplicação:', error)
            process.exitCode = 1
        })
}

module.exports = app
