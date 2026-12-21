# Backend do Portfólio

API REST em Node.js e Express responsável por autenticação, regras de negócio, persistência PostgreSQL, integrações externas e eventos em tempo real. Para visão geral e execução integrada, consulte o [README principal](../README.md).

## Responsabilidades

- Autenticação administrativa com JWT e bcrypt.
- CRUD de projetos, habilidades e experiências.
- Gerenciamento de configurações e pares de currículos.
- Cadastro conjunto das versões em português do Brasil (`pt-BR`) e inglês (`en`), vinculadas por `pairId` e ordenadas por `order` no JSON armazenado em `settings`.
- Vínculo entre PDFs legados já cadastrados ou complementação pela inclusão da versão ausente, sem substituir o arquivo original.
- Substituição individual do PDF de um currículo existente, preservando nome, descrição, idioma, ordem, par e URL.
- Persistência das versões em inglês de projetos, habilidades e experiências em colunas com sufixo `_en`.
- Consulta às APIs REST e GraphQL do GitHub.
- Envio de contatos, recuperação de senha e alertas com Resend.
- Eventos `refresh_data` via Socket.IO.
- Rate limiting geral da API e limites adicionais nas rotas de autenticação, contato e GitHub, com cache temporário para consultas externas.
- CORS restrito, cabeçalhos HTTP de segurança, validação de entradas e escape do conteúdo enviado por e-mail.

## Variáveis de ambiente

Crie o arquivo local a partir do modelo:

```bash
cp .env.example .env
```

As variáveis reconhecidas pelo código estão documentadas em [`backend/.env.example`](./.env.example) e no [README principal](../README.md#-variáveis-de-ambiente). Não armazene tokens, senhas ou chaves reais no repositório.

`JWT_SECRET` deve possuir pelo menos 32 caracteres. `FRONTEND_URL` define as origens HTTP/HTTPS adicionais aceitas pelo CORS e pode receber uma lista sem caminhos, separada por vírgulas. `ADMIN_SETUP_KEY` é enviada apenas no corpo da criação do primeiro administrador e nunca deve ser exposta no frontend.

## Banco de dados

O banco indicado em `DATABASE_URL` deve existir. Rode `npm run db:migrate` na raiz para criar ou atualizar as cinco tabelas. Na inicialização, a API usa o mesmo schema e insere habilidades e experiências iniciais se as tabelas estiverem vazias.

### Transferência do MySQL para a Aiven

1. Provisione um banco PostgreSQL vazio na Aiven. Em `backend/.env`, configure `DATABASE_URL` com a URI e `POSTGRES_SSL_CA_BASE64` com a CA desse serviço. No PowerShell, `[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path 'ca.pem').Path))` gera o valor da CA.
2. Mantenha no ambiente de importação os dados da origem MySQL em `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASSWORD`. Para uma origem remota com CA privada, configure `DB_SSL_CA_BASE64` com a CA da origem. Use um usuário MySQL somente de leitura se disponível.
3. Durante a janela de migração, pause as edições no painel, faça backup do MySQL e rode, na raiz:

   ```bash
   npm ci --prefix backend
   npm run db:import-mysql --prefix backend
   ```

   O importador usa uma leitura consistente da origem, copia as cinco tabelas em uma transação, confere as contagens e ajusta as sequências de IDs. Um destino com registros interrompe o processo. Importe antes de iniciar a API no novo banco, pois a inicialização pode preencher tabelas vazias.
4. Confirme projetos, habilidades, experiências, links de currículos e login em um ambiente de validação. Depois configure a URI e a CA no ambiente do backend publicado e use a versão da API compatível com PostgreSQL. Preserve o MySQL e a versão anterior do backend até validar a troca. Se for preciso voltar após novas edições no PostgreSQL, preserve essas alterações antes de religar a versão anterior.

### Reconstrução a partir do backup histórico

Se o MySQL original estiver indisponível, configure a URI e a CA do PostgreSQL da Aiven em `backend/.env`. Na raiz, execute:

```powershell
npm ci --prefix backend
npm run db:recover-portfolio --prefix backend
npm start --prefix backend
```

O comando de recuperação restaura os dois projetos e as configurações públicas do backup de 18/06/2026 e vincula o par de PDFs em português e inglês que já está em `frontend/public/curriculos`. Se encontrar projetos ou configurações conflitantes, cancela a transação. A API adiciona as habilidades e experiências iniciais ao iniciar com essas tabelas vazias.

Em um banco novo, cadastre o primeiro administrador pelo endpoint local de registro. Em outro terminal PowerShell, ajuste a porta se necessário e informe a mesma chave `ADMIN_SETUP_KEY` do backend e uma nova senha de pelo menos 12 caracteres.

```powershell
$adminRegistration = @{
  email = Read-Host 'E-mail do administrador'
  password = Read-Host 'Nova senha' -MaskInput
  setupKey = Read-Host 'ADMIN_SETUP_KEY' -MaskInput
}
try {
  Invoke-RestMethod -Uri 'http://localhost:3000/api/auth/register' -Method Post `
    -ContentType 'application/json' -Body ($adminRegistration | ConvertTo-Json)
} finally {
  Remove-Variable adminRegistration
}
```

Revise os textos de disponibilidade e as demais informações históricas antes de usar o banco publicado.

## Comandos

Execute dentro de `backend/`:

```bash
npm install
npm run dev
```

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia a API com reinicialização automática pelo nodemon. |
| `npm start` | Inicia a API com Node.js. |
| `npm run db:migrate` | Cria ou atualiza as cinco tabelas usando as variáveis de `backend/.env`. |
| `npm test` | Executa os testes locais com o test runner nativo do Node.js. |

Quando `PORT` não é definida, a API usa `http://localhost:3000`.

## Rotas principais

- `/api/auth`: cadastro inicial, login e redefinição de senha.
- `/api/projects`: consulta e gerenciamento de projetos.
- `/api/github`: repositórios, contribuições, linguagens e versão.
- `/api/contact`: envio do formulário de contato.
- `/api/settings`: configurações, cadastro conjunto, ordenação, edição, substituição de PDF e remoção de pares de currículos.
- `/api/skills`: consulta e gerenciamento de habilidades.
- `/api/experiences`: consulta e gerenciamento de experiências.

As operações administrativas de alteração são protegidas por autenticação, conforme definido nas rotas do backend.

## Controles de segurança

- O cadastro inicial exige `ADMIN_SETUP_KEY` e fica indisponível depois da criação do primeiro usuário.
- A criação inicial utiliza um bloqueio transacional no PostgreSQL para impedir que requisições concorrentes criem mais de um administrador.
- Senhas novas exigem de 12 a 128 caracteres; links de recuperação usam a origem configurada em `FRONTEND_URL`.
- O retorno da recuperação de senha não confirma se um e-mail está cadastrado.
- Tokens de recuperação são vinculados à senha atual e não podem ser reutilizados após uma redefinição bem-sucedida.
- PDFs são validados pelo tipo, assinatura inicial e limite de 5 MB antes do envio ao GitHub.
- O token do GitHub deve ser refinado e limitado ao repositório do portfólio, com acesso de conteúdo compatível com as consultas e o upload de PDFs.
- A conexão PostgreSQL remota usa TLS com validação do certificado e do host. Configure `POSTGRES_SSL_CA_BASE64` para uma CA privada, como a da Aiven.
- As chamadas ao GitHub possuem tempo limite para que indisponibilidades externas não mantenham requisições abertas indefinidamente.

No fluxo atual, remover um currículo pelo painel remove seu metadado de `resumes_links`, mas não apaga o PDF já versionado nem seu histórico no GitHub. A exclusão completa deve ser tratada em uma alteração futura e coordenada no repositório.
