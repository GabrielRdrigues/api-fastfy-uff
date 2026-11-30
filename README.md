# PokémonManager API

API REST para cadastrar Pokémon e treinadores, desenvolvida na disciplina de Tópicos Especiais em Engenharia de Software. O projeto cobre as aulas 7 a 12, a **Etapa 2** (Docker, PostgreSQL, Prisma, validação com Zod, integração resiliente com a PokéAPI, tratamento de erros e regras de equipe) e a **Etapa 3**: autenticação JWT, autorização RBAC, refresh token com rotação e revogação, e hardening da borda (Helmet, CORS, rate limit, sanitização e validação do `.env` com Zod). A **Etapa 4** adiciona testes automatizados (Jest + Supertest), CI no GitHub Actions, imagem Docker de produção, logs estruturados com Pino e o roteiro de deploy no Render.

Tecnologias: Node.js 24, TypeScript, Express 5, PostgreSQL 16, Prisma 6, Zod, Axios, bcryptjs, jsonwebtoken, Helmet, CORS, express-rate-limit, Docker Compose e Swagger.

Os imports internos usam os aliases `@domain`, `@application`, `@infrastructure` e `@main`, seguindo a organização do projeto de referência.

## Executar com Docker

### 1. Configurar o ambiente

Na raiz do projeto, crie o `.env` a partir do exemplo:

```bash
cp .env.example .env
```

No PowerShell, o comando equivalente é:

```powershell
Copy-Item .env.example .env
```

Configuração usada pelo projeto:

| Variável            | Valor sugerido                                                                |
| ------------------- | ----------------------------------------------------------------------------- |
| `PORT`              | `3333`                                                                        |
| `NODE_ENV`          | `development`                                                                 |
| `POSTGRES_HOST`     | `localhost`                                                                   |
| `POSTGRES_PORT`     | `5433`                                                                        |
| `POSTGRES_USER`     | `manager-api`                                                                 |
| `POSTGRES_PASSWORD` | Sua senha local                                                               |
| `POSTGRES_DB`       | `pokemon-manager`                                                             |
| `JWT_SECRET`        | Obrigatório, no mínimo 32 caracteres aleatórios                               |
| `JWT_EXPIRES_IN`    | `15m` (validade do access token)                                              |
| `REFRESH_TOKEN_EXPIRES_IN_DAYS` | `7`                                                               |
| `POKEAPI_BASE_URL`  | `https://pokeapi.co/api/v2`                                                   |
| `FRONTEND_URL`      | `http://localhost:3000` (origem liberada no CORS)                             |
| `USE_EXTERNAL_API`  | `true` para PokéAPI; `false` para o modo offline                              |
| `ADMINER_PORT`      | `8080`                                                                        |
| `PGADMIN_PORT`      | `5050`                                                                        |
| `PGADMIN_EMAIL`     | Login do pgAdmin Web                                                          |
| `PGADMIN_PASSWORD`  | Senha do pgAdmin Web                                                          |
| `DATABASE_URL`      | `postgresql://manager-api:SENHA@localhost:5433/pokemon-manager?schema=public` |

As variáveis são validadas com Zod em `src/infrastructure/config/env.ts` no boot. Se faltar `JWT_SECRET` ou algum valor for inválido, o servidor encerra com `process.exit(1)` e lista os campos com problema (fail-fast). Gere um segredo com `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

O PostgreSQL instalado diretamente no computador pode continuar em `localhost:5432`. O Compose publica o PostgreSQL do container em `localhost:5433` para evitar conflito. Dentro da rede do Docker, a API e o serviço de migração acessam `postgres:5432`.

### 2. Subir os serviços

```bash
docker compose up -d --build
docker compose ps
```

O fluxo de inicialização é:

1. `postgres` cria ou abre o banco no volume `postgres_data`;
2. `api` espera o banco ficar saudável, roda `prisma migrate deploy` e sobe o servidor.

As migrações versionadas em [prisma/migrations](prisma/migrations) recriam a estrutura das tabelas em qualquer computador. O volume preserva os registros naquele computador entre reinicializações.

Abra:

- API: <http://localhost:3333>
- Saúde da API e do banco: <http://localhost:3333/health>
- Swagger: <http://localhost:3333/api/docs>

Para acompanhar os logs:

```bash
docker compose logs -f api postgres
```

### 3. Conectar pelo pgAdmin Desktop

No pgAdmin, use **Register > Server** e configure:

| Campo                | Valor                          |
| -------------------- | ------------------------------ |
| Host name/address    | `localhost`                    |
| Port                 | `5433`                         |
| Maintenance database | `pokemon-manager`              |
| Username             | `manager-api`                  |
| Password             | O valor de `POSTGRES_PASSWORD` |

O pgAdmin Desktop é somente um cliente e pode ser usado sem nenhum serviço gráfico no Compose.

Para demonstrar as duas interfaces usadas no material do professor, o profile opcional `tools` disponibiliza Adminer e pgAdmin Web:

```bash
docker compose --profile tools up -d
```

- **Adminer:** abra <http://localhost:8080>, selecione PostgreSQL e use servidor `postgres`, banco `pokemon-manager` e as credenciais `POSTGRES_*`.
- **pgAdmin Web:** abra <http://localhost:5050> e entre com `PGADMIN_EMAIL` e `PGADMIN_PASSWORD`. Depois registre um servidor com host `postgres`, porta `5432`, banco `pokemon-manager` e as credenciais `POSTGRES_*`.

As credenciais `PGADMIN_*` servem apenas para entrar na interface web. As credenciais `POSTGRES_*` são usadas para conectar ao banco.

### 4. Parar e preservar os dados

```bash
docker compose down
```

Esse comando preserva o volume. `docker compose down -v` também remove o volume e apaga os registros do banco Docker. Em outro computador, o Compose e as migrações recriam as tabelas, mas os registros só são transferidos por backup/restore ou por outro mecanismo de sincronização.

## Endpoints

Todos os caminhos abaixo começam com `/api/v1`. 🔒 = exige `Authorization: Bearer <accessToken>`.

| Método | Caminho                         | Acesso                  | Comportamento                                               |
| ------ | ------------------------------- | ----------------------- | ----------------------------------------------------------- |
| POST   | `/auth/register`                | Público                 | Cadastra treinador com senha bcrypt; papel sempre `USER`    |
| POST   | `/auth/login`                   | Público                 | Retorna `accessToken` (JWT) e `refreshToken`                |
| POST   | `/auth/refresh-token`           | Público                 | Rotação: queima o refresh token e emite um novo par         |
| GET    | `/auth/me`                      | 🔒                      | Perfil do treinador logado                                  |
| POST   | `/auth/logout`                  | 🔒                      | Revoga o access token (blacklist) e os refresh tokens; `204` |
| GET    | `/me/team`                      | 🔒                      | Time do treinador do token                                  |
| POST   | `/me/team/catch`                | 🔒                      | Captura para o treinador do token                           |
| DELETE | `/me/team/:captureId`           | 🔒 dono ou ADMIN        | Solta o Pokémon (fica sem treinador)                        |
| PATCH  | `/trainers/:id/role`            | 🔒 GYM_LEADER ou ADMIN  | Altera o papel; só ADMIN concede/remove ADMIN               |
| GET    | `/trainers`, `/trainers/:id`    | Público                 | Lista/busca treinadores (sem senha)                         |
| PUT    | `/trainers/:id`                 | 🔒 dono ou ADMIN        | Atualiza o treinador                                        |
| DELETE | `/trainers/:id`                 | 🔒 dono ou ADMIN        | Libera a equipe e remove o treinador; `204`                 |
| POST   | `/trainers/:trainerId/captures` | 🔒 dono ou ADMIN        | Busca na PokéAPI e captura um Pokémon                       |
| GET    | `/trainers/:trainerId/team`     | Público                 | Lista a equipe do treinador                                 |
| GET    | `/trainers/:trainerId/achievements` | Público             | Conquistas e progresso                                      |
| GET    | `/pokemons`, `/pokemons/:id`    | Público                 | Lista com filtros e paginação / busca por ID                |
| GET    | `/pokemons/search`, `/count`    | Público                 | Busca parcial por nome / total                              |
| POST   | `/pokemons/:id/train`           | 🔒 dono ou ADMIN        | Treina o Pokémon                                            |
| POST/PUT/PATCH/DELETE | `/pokemons...`   | 🔒 ADMIN                | Cadastro, edição, nível e remoção manuais                   |
| GET    | `/pokedex/search?name=pikachu`  | Público                 | Consulta a PokéAPI sem persistir                            |

O corpo e os parâmetros são validados com Zod. Dados inválidos retornam `400`, sem token ou com token inválido/revogado `401`, papel sem permissão `403`, recursos ausentes `404`, duplicidades e equipe cheia `409`, excesso de requisições `429`.

### Segurança (Etapa 3)

- **Senhas**: `HashProvider` no domínio, `BcryptHashProvider` na infraestrutura. Respostas passam por `toTrainerResponse()` (lista branca), então senha e hash nunca aparecem no JSON.
- **JWT**: `ensureAuthenticated` valida `Authorization: Bearer <token>` (HS256 fixo) e injeta `req.user`; `ensureRole([...])` faz o RBAC. Papéis: `USER`, `GYM_LEADER`, `ADMIN`.
- **Sessões**: refresh tokens opacos guardados como hash SHA-256 (`refresh_tokens`), uso único. O logout coloca o access token em `revoked_tokens` até ele expirar.
- **Borda** (`src/main/app.ts`): Helmet → CORS (whitelist `FRONTEND_URL`) → rate limit global (100/15 min) → `express.json({ limit: '10kb' })` → sanitização NoSQL/XSS → Swagger → rate limit de auth (5/5 min em login, register e refresh) → rotas → `errorHandler`.

### Primeiro ADMIN

Pela API ninguém vira ADMIN sem um ADMIN existente. Crie o primeiro pelo terminal:

```bash
npm run admin:create -- admin@example.com Senha1234          # local
docker compose exec api node dist/src/main/scripts/create-admin.js admin@example.com Senha1234   # Docker
```

Se o e-mail já existir, o treinador é promovido a ADMIN. Treinadores criados antes da Etapa 3 não têm senha e não conseguem fazer login: cadastre-se de novo por `/auth/register`.

## Desenvolvimento local

Com Node.js 24 ou superior e PostgreSQL acessível pela `DATABASE_URL`:

```bash
npm ci
npm run db:migrate
npm run dev
```

| Comando                    | Finalidade                                          |
| -------------------------- | --------------------------------------------------- |
| `npm run dev`              | Inicia com recarga automática                       |
| `npm run build`            | Gera Prisma Client, Swagger e JavaScript compilado  |
| `npm start`                | Executa a versão compilada                          |
| `npm run prisma:generate`  | Gera o Prisma Client                                |
| `npm run db:migrate`       | Aplica migrações versionadas em ambiente executável |
| `npm run db:migrate:dev`   | Cria/aplica migrações durante desenvolvimento       |
| `npm run db:studio`        | Abre o Prisma Studio                                |
| `npm run lint`             | ESLint + Prettier (falha com qualquer warning)      |
| `npm run lint:fix`         | Corrige o que dá automaticamente                    |
| `npm run format`           | Formata `src/` e `tests/` com o Prettier            |
| `npm run typecheck`        | Checa os tipos sem gerar arquivos                   |
| `npm run admin:create`     | Cria ou promove um ADMIN                            |

## Testes (Etapa 4)

| Comando                    | O que roda                                                    |
| -------------------------- | ------------------------------------------------------------- |
| `npm run test:unit`        | Só os unitários (`tests/unit`), em memória, sem banco (~1s)   |
| `npm run test:integration` | Aplica as migrations no banco de testes e roda `tests/integration` |
| `npm run test:all`         | Unitários e depois integração                                 |
| `npm test`                 | Tudo, em sequência (`--runInBand`)                            |
| `npm run test:watch`       | Modo interativo                                               |
| `npm run test:coverage`    | Relatório de cobertura (`coverage/lcov-report/index.html`)    |
| `npm run test:ci`          | O que o GitHub Actions roda: tudo + cobertura mínima de 80%   |

- **Unitários** (`*.spec.ts`): entidades e casos de uso com dublês de `tests/mocks/` (repositórios em memória, `FakeHashProvider`, `FakeTokenProvider`). Padrão AAA.
- **Integração** (`*.test.ts`): Supertest em cima do `app` real, com todos os middlewares e o PostgreSQL. Usam o `.env.test`, que aponta para o banco `pokemanager_test` (criado sozinho pelo `migrate deploy`). Cada teste limpa as tabelas com `resetDatabase()`, que se recusa a rodar fora de um banco de testes.
- A PokéAPI nunca é chamada nos testes: o catálogo é o offline e o teste do gateway usa **nock**.

## CI (GitHub Actions)

O workflow `.github/workflows/ci.yml` roda em todo push/PR para `main` e `develop`: `npm ci` → lint → typecheck → migrations num PostgreSQL temporário → `npm run test:ci` → build. O relatório de cobertura fica como artefato do job.

Para bloquear merge com CI vermelho: **Settings → Branches → Add branch protection rule**, padrão `main`, marcar *Require a pull request before merging* e *Require status checks to pass* com o job `Lint, Build & Automated Tests`.

## Produção (Docker e Render)

O `Dockerfile` tem 3 estágios (`deps`, `builder`, `runner`). A imagem final só tem `dist/`, as dependências de produção e o Prisma, roda como usuário `node` e aplica as migrations ao iniciar. O servidor trata `SIGTERM`/`SIGINT` (graceful shutdown): para de aceitar conexões, fecha o Prisma e sai com código 0.

```bash
docker build -t pokemanager-api:prod .
docker run --rm pokemanager-api:prod whoami        # node
docker compose -f docker-compose.prod.yml up --build -d
docker compose -f docker-compose.prod.yml down     # nos logs: "Sinal SIGTERM recebido..."
```

O `docker-compose.prod.yml` usa outro projeto (`pokemanager-prod`) e outro volume, então não mexe no ambiente de desenvolvimento. Os dois usam a porta 3333: pare a API de dev antes (`docker compose stop api`).

Logs: em produção saem em JSON (Pino) com método, rota, status e tempo de resposta. `Authorization`, senhas e tokens aparecem como `[REDACTED]`. O `/health` testa o banco e fica fora do rate limit.

### Deploy no Render

1. **New + → PostgreSQL** (`pokemanager-db`, plano Free) e copie a *Internal Database URL*.
2. **New + → Web Service** com este repositório, runtime **Docker**, branch `main`, plano Free.
3. Em *Advanced*: **Health Check Path** `/health` e **Auto-Deploy** *After CI checks pass*.
4. Variáveis: `NODE_ENV=production`, `DATABASE_URL` (a URL interna), `JWT_SECRET` (≥ 32 caracteres), `JWT_EXPIRES_IN=15m`, `POKEAPI_BASE_URL=https://pokeapi.co/api/v2`, `FRONTEND_URL` (pode ser a própria URL do serviço). O `PORT` o Render injeta sozinho.
5. Depois do deploy: `https://<sua-url>.onrender.com/health` deve responder `"database": "connected"` e o Swagger fica em `/api/docs`.

## Estrutura

```text
prisma/                       Modelo e migrações versionadas
src/domain/                   Entidades, contratos e erros
src/application/              DTOs e casos de uso
src/infrastructure/database/  Prisma Client e repositórios
src/infrastructure/gateways/  PokéAPI via Axios e fallback em memória
src/infrastructure/config/    Validação do .env com Zod (fail-fast)
src/infrastructure/providers/ bcrypt, JWT e PokéAPI
src/infrastructure/http/      Controllers, schemas Zod, rotas, middlewares e config de borda
src/infrastructure/observability/ Logger (Pino)
src/main/                     Configuração, factories e servidor
database/                     SQL histórico da aula 8
tests/unit/                   Testes unitários (domínio e casos de uso)
tests/integration/            Testes de integração (Supertest + banco de testes)
tests/mocks/                  Dublês em memória e fakes
.github/workflows/            Pipeline de CI
```

Desenvolvido por Gabriel Rodrigues Marques Valim.
