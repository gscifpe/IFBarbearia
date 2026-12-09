require('dotenv').config()
const path = require('path')
const express = require('express')
const { engine } = require('express-handlebars')
const { Op, DataTypes } = require('sequelize')
const session = require('express-session')
const { hashPassword, isHashedPassword, verifyPassword } = require('./auth')
const {
    sequelize,
    Cliente,
    Profissional,
    Servico,
    Categoria,
    Agendamento,
    Pagamento,
    Avaliacao,
    Usuario
} = require('./models')

const sessionSecret = process.env.SESSION_SECRET ||
    (process.env.NODE_ENV === 'production' ? null : 'ifbarbearia-aprendendo')
if (!sessionSecret) throw new Error('Defina SESSION_SECRET antes de iniciar em produção.')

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
app.use(session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production'
    }
}))

app.use((req, res, next) => {
    res.locals.usuario = req.session.usuario || null
    next()
})

app.get('/login', (req, res) => {
    if (req.session.usuario) return res.redirect('/')
    res.render('login', {
        title: 'Login',
        layout: false,
        erro: req.query.erro ? 'E-mail ou senha inválidos.' : null
    })
})

app.get('/cadastro', (req, res) => {
    if (req.session.usuario) return res.redirect('/')
    res.render('cadastro', {
        title: 'Cadastro',
        layout: false,
        erro: req.query.erro ? 'Não foi possível cadastrar. Confira os dados informados.' : null
    })
})

app.post('/cadastro', async (req, res) => {
    try {
        const senha = await hashPassword(req.body.senha)
        await sequelize.transaction(async transaction => {
            const cliente = await Cliente.create({
                nome: req.body.nome,
                email: req.body.email,
                telefone: req.body.telefone,
                cpf: req.body.cpf || null
            }, { transaction })
            await Usuario.create({
                nome: req.body.nome,
                email: req.body.email,
                senha,
                perfil: 'cliente',
                clienteId: cliente.id
            }, { transaction })
        })
        res.redirect('/login')
    } catch (error) {
        res.redirect('/cadastro?erro=1')
    }
})

app.post('/login', async (req, res) => {
    const usuario = await Usuario.findOne({ where: { email: req.body.email } })

    if (!usuario || !await verifyPassword(req.body.senha, usuario.senha)) {
        return res.redirect('/login?erro=1')
    }
    if (!['administrador', 'cliente'].includes(usuario.perfil) ||
        (usuario.perfil === 'cliente' && !usuario.clienteId)) {
        return res.redirect('/login?erro=1')
    }
    if (!isHashedPassword(usuario.senha)) {
        await usuario.update({ senha: await hashPassword(req.body.senha) })
    }

    await new Promise((resolve, reject) => {
        req.session.regenerate(error => error ? reject(error) : resolve())
    })
    req.session.usuario = {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        perfil: usuario.perfil,
        clienteId: usuario.clienteId
    }
    res.redirect(usuario.perfil === 'administrador' ? '/' : '/agendamentos')
})

app.post('/logout', (req, res, next) => {
    req.session.destroy(error => {
        if (error) return next(error)
        res.redirect('/login')
    })
})

function exigirLogin(req, res, next) {
    if (!req.session.usuario) {
        if (req.path.startsWith('/api/')) {
            return res.status(401).json({ erro: 'É necessário fazer login.' })
        }
        return res.redirect('/login')
    }
    if (!['administrador', 'cliente'].includes(req.session.usuario.perfil) ||
        (req.session.usuario.perfil === 'cliente' && !req.session.usuario.clienteId)) {
        if (req.path.startsWith('/api/')) {
            return res.status(403).json({ erro: 'Perfil sem permissão de acesso.' })
        }
        return res.status(403).send('Perfil sem permissão de acesso.')
    }
    next()
}

function exigirPerfil(...perfis) {
    return (req, res, next) => {
        if (!perfis.includes(req.session.usuario.perfil)) {
            if (req.path.startsWith('/api/')) {
                return res.status(403).json({ erro: 'Você não tem permissão para acessar esta página.' })
            }
            return res.status(403).send('Você não tem permissão para acessar esta página.')
        }
        next()
    }
}

const exigirAdministrador = exigirPerfil('administrador')

app.use(exigirLogin)

app.use(['/clientes', '/profissionais', '/categorias', '/servicos', '/pagamentos', '/avaliacoes', '/api/pagamentos'], exigirAdministrador)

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
    const opcoes = {
        include: [Cliente, Profissional, Servico],
        order: [['dataHora', 'ASC']]
    }
    if (req.session.usuario.perfil === 'cliente') {
        opcoes.where = { clienteId: req.session.usuario.clienteId }
    }
    const agendamentos = await Agendamento.findAll(opcoes)
    res.render('agendamentos/listagem', {
        agendamentos: agendamentos.map(agendamento => agendamento.get({ plain: true })),
        title: 'Agendamentos',
        administrador: req.session.usuario.perfil === 'administrador'
    })
})

app.get('/agendamentos/agenda', exigirAdministrador, async (req, res) => {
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
    const [profissionais, servicos] = await Promise.all([
        Profissional.findAll({ where: { ativo: true }, order: [['nome', 'ASC']] }),
        Servico.findAll({ where: { ativo: true }, order: [['nome', 'ASC']] })
    ])
    const clientes = req.session.usuario.perfil === 'administrador'
        ? await Cliente.findAll({ where: { ativo: true }, order: [['nome', 'ASC']] })
        : []
    res.render('agendamentos/formulario', {
        agendamento: null,
        clientes: clientes.map(cliente => cliente.get({ plain: true })),
        profissionais: profissionais.map(profissional => profissional.get({ plain: true })),
        servicos: servicos.map(servico => servico.get({ plain: true })),
        formAction: '/agendamentos',
        title: 'Agendamentos',
        administrador: req.session.usuario.perfil === 'administrador'
    })
})

app.post('/agendamentos', async (req, res) => {
    const clienteId = req.session.usuario.perfil === 'administrador'
        ? req.body.clienteId
        : req.session.usuario.clienteId
    await Agendamento.create({
        dataHora: req.body.dataHora,
        clienteId,
        profissionalId: req.body.profissionalId,
        servicoId: req.body.servicoId,
        status: req.body.status || 'agendado',
        observacoes: req.body.observacoes
    })
    res.redirect('/agendamentos')
})

app.get('/agendamentos/:id/editar', exigirAdministrador, async (req, res) => {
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

app.post('/agendamentos/:id', exigirAdministrador, async (req, res) => {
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

app.post('/agendamentos/:id/excluir', exigirAdministrador, async (req, res) => {
    const agendamento = await Agendamento.findByPk(req.params.id)
    if (!agendamento) return res.sendStatus(404)
    await agendamento.destroy()
    res.redirect('/agendamentos')
})

app.get('/api/pagamentos', async (req, res) => {
    const pagamentos = await Pagamento.findAll({ order: [['id', 'DESC']] })
    res.json(pagamentos.map(pagamento => pagamento.get({ plain: true })))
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
        .then(async () => {
            const queryInterface = sequelize.getQueryInterface()
            const colunasUsuario = await queryInterface.describeTable('usuarios')
            if (!colunasUsuario.perfil) {
                await queryInterface.addColumn('usuarios', 'perfil', {
                    type: DataTypes.STRING(20),
                    allowNull: false,
                    defaultValue: 'cliente'
                })
            }
            if (!colunasUsuario.cliente_id) {
                await queryInterface.addColumn('usuarios', 'cliente_id', {
                    type: DataTypes.INTEGER,
                    allowNull: true
                })
            }
            const [admin] = await Usuario.findOrCreate({
                where: { email: 'admin@barbearia.com' },
                defaults: {
                    nome: 'Administrador',
                    email: 'admin@barbearia.com',
                    senha: await hashPassword('123456'),
                    perfil: 'administrador'
                }
            })
            await admin.update({ perfil: 'administrador', clienteId: null })
            app.listen(process.env.PORT || 3000, () => {
                console.log(`Barbearia disponível em http://localhost:${process.env.PORT || 3000}`)
            })
        })
        .catch(error => {
            console.error('Não foi possível iniciar a aplicação:', error)
            process.exitCode = 1
        })
}

sequelize.sync()
  .then(() => {
    console.log('Tabelas criadas/sincronizadas no Supabase!')
    app.listen(3000, () => console.log('Servidor rodando na porta 3000'))
  })
  .catch(err => console.error('Erro ao conectar:', err))

module.exports = app
