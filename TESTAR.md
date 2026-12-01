# Testar no notebook

Suba o ambiente na raiz do projeto (o `.env` local já foi criado):

```bash
docker compose up -d --build
docker compose ps -a
```

Abra http://localhost:3333/api/docs. Em cada rota, clique em **Try it out**, preencha os parâmetros/corpo e clique em **Execute**. As rotas abaixo têm prefixo `/api/v1`. Copie os IDs retornados em `data.id` para os próximos passos.

## Roteiro manual — Etapa 3 (segurança)

1. **POST /auth/register** (201). O `role` enviado é ignorado e a resposta não traz senha:
   ```json
   {"name":"Ash Ketchum","email":"ash@example.com","city":"Pallet Town","password":"pikachu123","role":"ADMIN"}
   ```
2. **POST /auth/login** com `{"email":"ash@example.com","password":"pikachu123"}` (200). Copie `accessToken` e `refreshToken`.
3. Clique em **Authorize 🔓**, cole o `accessToken` e confirme.
4. **GET /auth/me** — 200 com o seu perfil. Sem token: 401.
5. **POST /me/team/catch** com `{"name":"pikachu","level":5}` — 201; `trainerId` é o seu ID (vem do token).
6. **DELETE /me/team/{captureId}** com o `data.id` do passo 5 — 200; o Pokémon fica sem treinador. Com o token de outro treinador: **403**.
7. **PATCH /trainers/{id}/role** com `{"role":"GYM_LEADER"}` usando token de `USER` — **403**. Crie um ADMIN no terminal e repita com o token dele — 200:
   ```bash
   docker compose exec api node dist/src/main/scripts/create-admin.js admin@example.com Senha1234
   ```
8. **POST /auth/refresh-token** com `{"refreshToken":"..."}` — 200 e um novo par. Reenviar o refresh token antigo: **401** (rotação).
9. **POST /auth/logout** — 204. Repetir **GET /auth/me** com o mesmo token: **401** "Sessão encerrada".
10. Faça mais de 5 chamadas a login/register/refresh em 5 minutos: **429**.

## Roteiro manual — Etapas anteriores

Rotas de escrita em `/pokemons` (POST, PUT, PATCH level, DELETE) exigem token de **ADMIN**. Treinar exige ser o dono do Pokémon ou ADMIN. PUT/DELETE de `/trainers/{id}` e `POST /trainers/{trainerId}/captures` exigem ser o próprio treinador ou ADMIN. O cadastro de treinador agora é feito em `POST /auth/register`.

1. Cadastre e autentique um treinador pelos passos 1–3 acima.
2. **POST /pokemons** — criar um Pokémon sem treinador (201):
   ```json
   {"name":"pikachu","level":5}
   ```
   O servidor consulta a PokéAPI para preencher tipo, HP e outros atributos. `type` e `hp` enviados na criação são sobrescritos pelo catálogo. O nível padrão é 1.
3. **PUT /pokemons/{id}** — vincular ao treinador (200):
   ```json
   {"trainerId":"COLE-O-UUID-DO-TREINADOR"}
   ```
4. **POST /trainers/{trainerId}/captures** — capturar outro Pokémon (201):
   ```json
   {"name":"charmander","level":10}
   ```
   Capturar cria um novo registro; repetir a espécie é permitido.
5. **GET /trainers/{trainerId}/team** — conferir a equipe. Repita capturas até completar seis. A sétima deve retornar **409**. Cadastro direto e transferência por PUT também respeitam esse limite.
6. **PATCH /pokemons/{id}/level** com `{"level":25}` — retorna **204**, sem corpo. Consulte **GET /pokemons/{id}** para confirmar.
7. **GET /pokemons** — experimente `page=1`, `limit=10`, `type=ELECTRIC`, `minLevel=1`, `maxLevel=50`. A resposta traz `data` e `meta`. Teste também **GET /pokemons/search?name=pika** e **GET /pokemons/count**.
8. **PUT /pokemons/{id}** com `{"trainerId":null}` — libera uma vaga, mantendo o Pokémon. Omitir `trainerId` mantém o vínculo atual.
9. **PUT /trainers/{id}** com `{"city":"Niterói"}` — atualiza o treinador.
10. **DELETE /trainers/{id}** — retorna **204** e deixa seus Pokémon sem treinador; eles continuam cadastrados. Confira pelos IDs.
11. **DELETE /pokemons/{id}** — retorna **204**. Consultar novamente o ID retorna **404**.

## Casos de erro

| Experimento | Esperado |
| --- | --- |
| Repetir e-mail, inclusive com maiúsculas | 409 |
| Repetir ID de Pokémon | 409 |
| Equipe com seis e tentar adicionar outro | 409 |
| Nome de espécie inexistente | 404 |
| Consultar/capturar com UUID válido de treinador inexistente | 404 |
| Cadastrar Pokémon com `trainerId` válido, mas inexistente (chave estrangeira) | 400 |
| ID de treinador que não é UUID | 400 |
| Rota protegida sem `Authorization` ou com token adulterado | 401 |
| Token após logout | 401 |
| Usuário `USER` alterando papel | 403 |
| `GYM_LEADER` concedendo `ADMIN` ou alterando o próprio papel | 403 |
| Soltar Pokémon de outro treinador | 403 |
| Corpo JSON maior que 10kb | 413 |
| Origem de navegador fora do `FRONTEND_URL` | 403 |
| Mais de 5 tentativas de login em 5 minutos | 429 |
| E-mail inválido, nome de treinador com menos de 3 caracteres ou cidade com menos de 2 | 400 |
| Nome de Pokémon com menos de 2 caracteres | 400 |
| Nível 0, 101, fracionário ou string | 400 |
| HP negativo ou tipo não aceito | 400 |
| Campo extra no corpo ou atualização vazia `{}` | 400 |
| `minLevel` maior que `maxLevel`, página 0 ou limite maior que 50 | 400 |
| JSON malformado | 400 |

Tipos aceitos nos campos/filtros: FIRE, WATER, GRASS, ELECTRIC, POISON e FLYING; são normalizados para maiúsculas. O catálogo pode retornar outros tipos, mas esses outros tipos não são aceitos como filtro pelo schema atual.

Falhas de conexão/timeout na PokéAPI são tratadas como **503** pelo código. Não são simuladas pelo teste abaixo. Para explorar sem internet, altere `USE_EXTERNAL_API=false` no `.env` e execute `docker compose up -d api`; esse modo usa um catálogo limitado em memória, mantendo a persistência no PostgreSQL.

## Repetir os testes automáticos

Com os containers iniciados:

```bash
docker compose exec -T api node < scripts/test-flows.cjs
```

O script usa a API real e o PostgreSQL dos containers. Verifica respostas HTTP e conteúdo, cria registros exclusivos e apaga somente os registros da própria execução ao terminar. No modo padrão, depende da disponibilidade da PokéAPI. Se interrompido à força, pode deixar registros de teste.

O comando antigo `npm run test:integration` referencia um arquivo ausente neste checkout; use o comando acima para este roteiro.

## Operação

```bash
# Logs
docker compose logs --tail=100 api migrate postgres
# Parar preservando o banco
docker compose down
# Voltar a iniciar
docker compose up -d
```

O serviço `migrate` encerrado com código 0 é esperado. Evite `docker compose down -v` se quiser manter os registros: `-v` apaga os volumes do banco.

## Treinamento

No Swagger, use **POST /api/v1/pokemons/{id}/train**, sem corpo ou com `{}`. O treino calcula o XP pela espécie: `floor(baseExperience / 4)`, com mínimo de 1, e retorna nível, saldo de XP, XP que falta para subir e próximo horário disponível. Para Pikachu, o ganho é 28 XP. Repetir antes de 30 minutos retorna 409. Nível 100 também retorna 409; ID ausente no banco retorna 404; enviar `experience` ou `level` no corpo retorna 400.

O XP ganho é `floor(baseExperience / 4)`, com mínimo de 1. Para Pikachu, `baseExperience=112`, então cada treino concede 28 XP. Cada subida custa `100 × nível atual` XP. PATCH e PUT de nível continuam disponíveis para testes, sem zerar XP nem descanso. A gravação do treino e das conquistas usa uma transação. Ainda não há proteção para dois treinos simultâneos do mesmo Pokémon.

Teste de cálculo e relógio, sem esperar 30 minutos: `npm run test:training`.

Para executar os testes de treinamento usando o Node do container já compilado:

```bash
docker compose exec -T api node < tests/training.test.cjs
```

## Conquistas permanentes

Antes de testar a nova versão, aplique a migração e recrie o container da API:

```bash
docker compose build api migrate
docker compose run --rm migrate
docker compose up -d api
```

Esses comandos preservam os dados. Um simples `restart` não aplica a nova estrutura.

1. Crie um treinador e consulte **GET /trainers/{trainerId}/achievements**: as três conquistas começam bloqueadas, com `unlockedAt: null` e progresso zero.
2. Capture um Pikachu de nível 1: `FIRST_CAPTURE` deve ficar desbloqueada e ter uma data. `FULL_TEAM` mostra progresso 1 de 6.
3. Complete seis Pokémon: `FULL_TEAM` fica desbloqueada.
4. Use **PATCH /pokemons/{id}/level** com `{"level":10}`: `LEVEL_10` fica desbloqueada. Chegar ao nível 10 por treino ou capturar um Pokémon nesse nível também conta.
5. Reduza o nível e remova Pokémon: as conquistas continuam desbloqueadas e com a mesma data. O progresso das desbloqueadas permanece completo.
6. Repita uma condição: não deve criar outra linha nem mudar `unlockedAt`. Confira a tabela `trainer_achievements` pelo pgAdmin.
7. Exclua o treinador: suas conquistas também são excluídas.
8. Consulte com UUID inválido (400) ou UUID válido inexistente (404).

Cadastro direto com treinador e transferência por PUT também contam. Equipes anteriores à atualização recebem as conquistas correspondentes ao estado atual na migração; a data registrada nesse caso é a da migração.

Teste automatizado, com o PostgreSQL do Docker no ar: `npm run test:integration` (o arquivo é `tests/integration/achievements.test.ts`). Ele usa o banco `pokemanager_test`, o catálogo offline e verifica persistência, duplicatas, treino, transferência, erros, exclusão em cascata e rollback quando a conquista não pode ser salva. O banco de desenvolvimento não é tocado.
