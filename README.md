# IFBarbearia

Aplicação de gerenciamento de barbearia feita com Express, Sequelize, SQLite e
Handlebars.

## Executar

Instale as dependências com `npm install` e inicie com `npm start`. O servidor
fica disponível em `http://localhost:3000` (ou na porta definida pela variável
de ambiente `PORT`). O banco SQLite `database.sqlite` é criado na raiz do
projeto e as tabelas são sincronizadas na inicialização.

## Rotas

- `/` — página inicial
- `/clientes` e `/profissionais` — listagem, cadastro, edição e exclusão; ambos
  também têm páginas de detalhes
- `/categorias`, `/servicos`, `/agendamentos`, `/pagamentos` e `/avaliacoes` —
  listagem, cadastro, edição e exclusão
- `/agendamentos/agenda` — agendamentos do dia

Os formulários usam `POST` para criar, atualizar e excluir registros.

## Aplicação React de pagamentos

A listagem React é uma aplicação separada em `react-app/`. Inicie o servidor
principal com `npm start` e, em outro terminal, execute:

```sh
npm install --prefix react-app
npm run dev --prefix react-app
```

Abra `http://localhost:5173` para consultar os pagamentos. Entre como
administrador pelo link da aplicação; a listagem consome `GET /api/pagamentos`,
uma rota protegida que retorna todos os registros em JSON.

## Login

As páginas internas ficam disponíveis somente após o login.

- E-mail: `admin@barbearia.com`
- Senha: `123456`

Na primeira execução, o usuário padrão é criado automaticamente no banco.

Há dois perfis:

- Administrador: acessa todas as áreas de gerenciamento.
- Cliente: pode criar uma conta em `/cadastro`, fazer novos agendamentos e
  visualizar somente seus próprios agendamentos.

As senhas são armazenadas com hash. Contas criadas antes dessa proteção têm a
senha convertida automaticamente no próximo login. As rotas administrativas
também são bloqueadas no servidor para clientes, mesmo que tentem abri-las
diretamente.

Em produção, defina a variável de ambiente `SESSION_SECRET` com um valor
aleatório e mantenha `NODE_ENV=production` para habilitar cookies seguros.

