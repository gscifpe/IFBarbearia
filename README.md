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

