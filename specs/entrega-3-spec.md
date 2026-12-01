# O que devemos entregar na Entrega 3

Na entrega 3 deveremos ter "Tratamento global de erros de infraestrutura", "Integração com APIs externas (Gateway pattern)", "Autenticação JWT e Autorização RBAC","Renovação com Refresh Token, Revogação e Rota", "Segurança prática em APIs"

# Os requisitos técnicos e de entrega estão abaixo:

Escopo: Módulo de segurança completo e proteção contra vulnerabilidades web.
Endpoints Mínimos:
• POST /api/v1/auth/register — Cadastro de treinador com senha criptografada.
• POST /api/v1/auth/login — Autenticação e emissão de JWT Bearer Token e
Refresh Token.
• POST /api/v1/me/team/catch — Rota protegida (utiliza o ID do treinador extraído do
Token JWT).
• DELETE /api/v1/me/team/:captureId — Soltar Pokémon (apenas o próprio dono
autenticado pode soltar).
• PATCH /api/v1/trainers/:id/role — Alteração de perfil de acesso (Protegida por
RBAC: Apenas papel GYM_LEADER/Admin).
Requisitos Técnicos:
• Criptografia de senhas com bcrypt ou argon2.
• Middleware de autenticação JWT validando cabeçalho Authorization: Bearer
<token>.
• Aplicação de middlewares de segurança: Helmet (HTTP Headers), Cors e Rate
Limiter (Prevenção contra Brute Force).
• DTOs e Serialização para garantir que hash de senhas e dados sensíveis nunca
vazem no JSON.
• Validação de .env usando Zod no startup do servidor.

As aulas do meu professor em markdown estão abaixo:

# Autenticação JWT e Autorização RBAC

## Teoria - Fundamentos de Autenticação e RBAC

Em sistemas de software profissionais, segurança não é um recurso adicional (feature), mas uma propriedade transversal do sistema (cross-cutting concern). Ignorar a separação rigorosa entre Autenticação e Autorização é a principal causa de vazamento de dados, sequestro de contas e comprometimento de infraestrutura.

### 1. Autenticação vs. Autorização

- Autenticação (Quem é você?): O processo de verificar a identidade do usuário (e-mail e senha hashed).

- Autorização (O que você pode fazer?): O processo de verificar se a identidade autenticada tem permissão/papel (Role) para acessar um recurso ou executar uma ação.

**A Analogia do Hotel**:

Uma das maiores confusões na engenharia de software é tratar Autenticação e Autorização como uma coisa só. Para consolidar esse conceito com os alunos, utilizamos a Analogia do Check-in de Hotel:

```txt

🔑 AUTENTICAÇÃO ("Quem é você?")
    └─ Você chega à recepção do hotel, apresenta seu documento de identidade (E-mail/Senha).
       O hotel confirma que você é uma pessoa real e lhe entrega o Cartão de Acesso (JWT).

 🚪 AUTORIZAÇÃO ("Aonde você pode ir?")
    └─ Você encosta o Cartão de Acesso (JWT) na porta do quarto 302. A porta ABRE.
       Se você tentar encostar o mesmo cartão na Suíte Presidencial ou na Sala dos Servidores,
       a porta PERMANECE FECHADA e dispara um alarme (Status 403 Forbidden).

```

**O Triângulo da Segurança HTTP**:

| Conceito      | Pergunta                             | Mecanismo                                        | Código HTTP de Falha |
|---------------|--------------------------------------|--------------------------------------------------|----------------------|
| Identificação | "Quem você diz que é?"               | Payload da Requisição (E-mail, Login)            | —                    |
| Autenticação  | "Você pode provar quem é?"           | Validação de Senha / Assinatura do Token JWT     | 401 Unauthorized     |
| Autorização   | "Você tem permissão para esta ação?" | Verificação de Papel (Role) ou Permissão (Scope) | 403 Forbidden        |

**Dica Importante:** O status 401 Unauthorized na verdade significa "Não Autenticado" (Token ausente ou inválido). O status 403 Forbidden significa "Não Autorizado" (Você está autenticado, mas seu papel não tem permissão).

### 2. A Estrutura do JWT (JSON Web Token) e Segurança Stateless

Em arquiteturas legadas ou monolíticas, utilizavam-se Sessões Stateful (armazenadas em memória do servidor ou em banco Redis). Em microsserviços e APIs REST de alta escala, adotamos o modelo Stateless com JWT (JSON Web Token).

Por que JWT em APIs RESTful?

- Escalabilidade Horizontal Nativa: Como o servidor não precisa guardar a sessão do usuário na memória RAM, você pode subir 100 instâncias do seu container Docker rodando o Node.js. Qualquer container consegue validar a assinatura do JWT de forma independente apenas conhecendo a chave secreta (JWT_SECRET).

- Auto-Contido (Self-Contained): O token carrega consigo os dados essenciais do usuário (ex: sub [ID do usuário] e role [Papel de Acesso]). Não é necessário fazer uma consulta ao banco de dados em todas as requisições para descobrir o nome ou papel de quem está chamando a API.

```txt

 ┌─────────────────────────────────────────────────────────────────────────┐
 │                            ESTRUTURA DO JWT                             │
 ├───────────────────┬─────────────────────────────────┬───────────────────┤
 │     HEADER        │             PAYLOAD             │     SIGNATURE     │
 │ (Algoritmo e Tipo)│      (Declarações públicas)      │  (Assinatura Hash)│
 ├───────────────────┼─────────────────────────────────┼───────────────────┤
 │ {                 │ {                               │ HMACSHA256(       │
 │   "alg": "HS256", │   "sub": "usr_98123",           │   base64Url(Header)│
 │   "typ": "JWT"    │   "role": "ADMIN",              │   + "." +         │
 │ }                 │   "exp": 1735689600             │   base64Url(Payload),│
 │                   │ }                               │   secret)         │
 └───────────────────┴─────────────────────────────────┴───────────────────┘

```

**Atenção para a Clean Architecture:** Os dados contidos no Payload do JWT são apenas codificados em Base64, NÃO são criptografados. Qualquer pessoa pode decodificar o Payload. Nunca coloque senhas, dados de cartão ou informações sensíveis de saúde/negócio dentro do Payload do JWT!

### 3. Por Que Adotar o Padrão RBAC (Role-Based Access Control)?

Em aplicações comerciais, controlar acesso via if/else espalhado pelo código (ex: if (user.email === 'admin@empresa.com')) é uma receita para o desastre. O RBAC (Controle de Acesso Baseado em Papéis) resolve isso agrupando permissões em papéis conceituais.

A Hierarquia do RBAC no PokéManager:

```txt

┌────────────────────────┐
                  │    Usuário Anônimo     │
                  └───────────┬────────────┘
                              │ (Apenas Leitura Pública)
                              ▼
                  ┌────────────────────────┐
                  │    TREINADOR (USER)    │
                  ├────────────────────────┤
                  │ • Ver Pokémons         │
                  │ • Capturar Pokémons    │
                  │ • Atualizar Meu Perfil │
                  └───────────┬────────────┘
                              │ (Herda permissões + privilégios elevados)
                              ▼
                  ┌────────────────────────┐
                  │     MESTRE (ADMIN)     │
                  ├────────────────────────┤
                  │ • Deletar Treinadores  │
                  │ • Criar novos Pokémons │
                  │ • Promover Contas      │
                  └────────────────────────┘

```

Benefícios do RBAC:

1. Minimização de Privilégios (Principle of Least Privilege): Cada usuário recebe apenas o nível de acesso estritamente necessário para desempenhar sua função.

2. Manutenibilidade: Se no futuro a empresa criar o papel MODERATOR, basta adicionar o novo valor ao enum e criar as regras de middleware sem alterar as entidades centrais do sistema.

3. Auditoria e Compliance (LGPD / ISO 27001): Permite rastrear exatamente quem executou cada operação destrutiva no banco de dados.

### 4. Autenticação e RBAC Dentro da Clean Architecture

Onde moram os conceitos de Segurança na Clean Architecture?

```txt

🟢 CAMADA DE DOMÍNIO (domain/)
    ├── Entities/User.ts ──────> (Entidade possui o campo 'role' e regras de senha)
    ├── Providers/HashProvider.ts (Interface/Contrato para criptografia de senha - DIP)
    └── Errors/UnauthorizedError.ts (Exceção semântica de autenticação)

 🔵 CAMADA DE APLICAÇÃO (application/)
    └── UseCases/AuthenticateUser.ts (Valida credenciais, gera o JWT Token)

 🔴 CAMADA DE INFRAESTRUTURA (infrastructure/)
    ├── Providers/BcryptHashProvider.ts (Implementação concreta do bcryptjs)
    ├── Middlewares/ensureAuthenticated.ts (Valida o cabeçalho Bearer Token)
    └── Middlewares/ensureRole.ts (Guarda de rota RBAC - Borda)

```

A Regra de Ouro da Inversão de Dependência no Login:

O Use Case AuthenticateUserUseCase não chama a biblioteca bcryptjs diretamente. Ele depende de uma interface HashProvider.

Assim, se amanhã a equipe decidir trocar o algoritmo bcrypt por Argon2 ou scrypt (padrões modernos recomendados pela OWASP), nenhum código de Use Case ou Teste de Domínio precisará ser alterado — alteramos apenas a implementação de infraestrutura!

### 5. Extensão de Tipos e Injeção de Contexto no Express

Para transmitir com segurança as informações do usuário autenticado entre os middlewares e os Controllers, estendemos a definição global de tipos do Express (@types/express):

```ts

// src/@types/express/index.d.ts
declare namespace Express {
  export interface Request {
    user?: {
      id: string;
      role: string;
    };
  }
}

```

Dessa forma, qualquer rota protegida pelo middleware ensureAuthenticated terá acesso instantâneo e totalmente tipado ao req.user.id e req.user.role sem fazer type casting manual.

## Live Coding Hands-on - Módulo de Autenticação

### Passo 0: Pré-requisitos

Antes de iniciar o desenvolvimento do módulo de autenticação, certifique-se de ter instalado todas as dependências do projeto e configurado o banco de dados corretamente.

Além disso atualize a entidade de usuário e os repositórios para refletir as mudanças no schema do Prisma, incluindo o campo de senha e o papel do usuário.

### Passo 1: Atualização do Schema do Prisma (prisma/schema.prisma)

Adicionamos o enum de papéis e o campo de senha (criptografada) na tabela de Usuários/Treinadores:

```sql

enum Role {
  USER
  ADMIN
}

model User {
  id        String   @id @default(uuid())
  name      String
  email     String   @unique
  password  String
  role      Role     @default(USER)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("users")
}

```

Após alterar o schema, você precisa gerar a migração em SQL e atualizar a estrutura do banco de dados relacional.

```bash

npx prisma migrate dev --name add_rbac_and_auth_to_users

```

Se necessário, removo os dados do seu banco de dados antes de aplicar a migração:

```bash

npx prisma migrate reset

```

Atualizar as Tipagens do Prisma Client, se necessário:

```bash

npx prisma generate

```

Como o Enum fica disponível no seu código TypeScript?

```ts

// Exemplo de uso no seu Repositório ou Seeder
import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

async function createAdmin() {
  await prisma.user.create({
    data: {
      name: 'Ash Ketchum (Mestre)',
      email: 'ash@pokemanager.com',
      password: 'hash_gerado_pelo_bcrypt', // $2a$08$...
      role: Role.ADMIN, // Tipado via Prisma Client!
    },
  });
}

```

### Passo 2: Gateway/Provider de Criptografia no Domínio (src/domain/providers/hash-provider.ts)

Seguindo o DIP, o Domínio define o contrato de hashing de senha sem depender diretamente da biblioteca bcryptjs:

```ts

// src/domain/providers/hash-provider.ts
export interface HashProvider {
  generateHash(payload: string): Promise<string>;
  compareHash(payload: string, hashed: string): Promise<boolean>;
}

```

Implementação concreta na Infraestrutura (src/infrastructure/providers/bcrypt-hash-provider.ts):

```ts

// src/infrastructure/providers/bcrypt-hash-provider.ts
import { compare, hash } from 'bcryptjs';
import { HashProvider } from '@domain/providers/hash-provider';

export class BcryptHashProvider implements HashProvider {
  async generateHash(payload: string): Promise<string> {
    return hash(payload, 8);
  }

  async compareHash(payload: string, hashed: string): Promise<boolean> {
    return compare(payload, hashed);
  }
}

```

Instale a dependência do bcryptjs:

```bash

npm install bcryptjs

```

### Passo 3: Use Case de Autenticação (src/application/useCases/authenticateUser.ts)

```ts

// src/application/useCases/authenticateUser.ts
import { UserRepository } from '@domain/repositories/user.repository';
import { HashProvider } from '@domain/providers/hash-provider';
import { AppError } from '@domain/errors/app-error';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import { sign } from 'jsonwebtoken';

interface AuthenticateRequest {
  email: string;
  password: string;
}

interface AuthenticateResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  token: string;
}

export class AuthenticateUserUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly hashProvider: HashProvider
  ) {}

  async execute({ email, password }: AuthenticateRequest): Promise<AuthenticateResponse> {
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      throw new UnauthorizedError('Credenciais inválidas');
    }

    const passwordMatched = await this.hashProvider.compareHash(password, user.password);

    if (!passwordMatched) {
      throw new UnauthorizedError('Credenciais inválidas');
    }

    // Geração do JWT Token
    const jwtSecret = process.env.JWT_SECRET || 'default_secret';
    const token = sign({ role: user.role }, jwtSecret, {
      subject: user.id,
      expiresIn: '1d',
    });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    };
  }
}

```

Instale as dependências necessárias:

```bash

npm install jsonwebtoken

```

### Passo 4: Middlewares de Proteção da Borda

A. Middleware de Autenticação (src/infrastructure/http/middlewares/ensure-authenticated.ts)

```ts

// src/infrastructure/http/middlewares/ensure-authenticated.ts
import { Request, Response, NextFunction } from 'express';
import { verify } from 'jsonwebtoken';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';

interface TokenPayload {
  sub: string;
  role: string;
  iat: number;
  exp: number;
}

export const ensureAuthenticated = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    throw new UnauthorizedError('Token JWT não fornecido');
  }

  const [, token] = authHeader.split(' ');

  try {
    const jwtSecret = process.env.JWT_SECRET || 'default_secret';
    const decoded = verify(token, jwtSecret) as TokenPayload;

    // Anexa as informações do usuário autenticado no objeto Request do Express
    req.user = {
      id: decoded.sub,
      role: decoded.role,
    };

    return next();
  } catch {
    throw new UnauthorizedError('Token JWT inválido ou expirado');
  }
};

```

B. Middleware de RBAC (src/infrastructure/http/middlewares/ensure-role.ts)

```ts

// src/infrastructure/http/middlewares/ensure-role.ts
import { Request, Response, NextFunction } from 'express';
import { AppError } from '@domain/errors/app-error';

export const ensureRole = (roles: string[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError('Usuário não autenticado', 401);
    }

    if (!roles.includes(req.user.role)) {
      throw new AppError('Acesso não autorizado para este recurso', 403);
    }

    return next();
  };
};

```

### Passo 5: Protegendo as Rotas com Swagger Autogen

Atualizar a Rota com o Middleware e Comentários Swagger:

```ts

// src/infrastructure/http/routes/address-routes.ts
import { Router } from 'express';
import { validateRequest } from '../middlewares/validate-request';
import { ensureAuthenticated } from '../middlewares/ensure-authenticated';
import { getAddressByCepSchema } from '../schemas/address-schemas';
import { makeAddressController } from '@main/factories/make-address-controller';

const addressRoutes = Router();
const addressController = makeAddressController();

addressRoutes.get(
  '/:cep',
  ensureAuthenticated, // Exige token JWT válido para acessar a rota
  validateRequest({ params: getAddressByCepSchema }),
  (req, res, next) => {
    /*
      #swagger.tags = ['Endereços']
      #swagger.summary = 'Busca detalhes de endereço por CEP'
      #swagger.description = 'Consome o gateway do ViaCEP na Boundary Layer. Requer autenticação por Bearer Token.'
      #swagger.security = [{ "bearerAuth": [] }]

      #swagger.parameters['cep'] = {
        in: 'path',
        description: 'CEP com 8 dígitos numéricos',
        required: true,
        type: 'string',
        example: '01001000'
      }

      #swagger.responses[200] = {
        description: 'Endereço encontrado com sucesso.',
        schema: {
          street: 'Praça da Sé',
          neighborhood: 'Sé',
          city: 'São Paulo',
          state: 'SP'
        }
      }

      #swagger.responses[400] = {
        description: 'Validação de borda (Zod) - CEP inválido.',
        schema: {
          status: 'error',
          message: 'Dados de entrada inválidos',
          details: [{ field: 'cep', message: 'O CEP deve conter exatamente 8 dígitos numéricos' }]
        }
      }

      #swagger.responses[401] = {
        description: 'Não Autenticado - Bearer Token ausente ou inválido.',
        schema: {
          status: 'error',
          message: 'Token JWT não fornecido ou inválido'
        }
      }

      #swagger.responses[404] = {
        description: 'Endereço não encontrado para o CEP informado.',
        schema: {
          status: 'error',
          message: 'Endereço para o CEP informado não encontrado'
        }
      }

      #swagger.responses[503] = {
        description: 'Serviço do ViaCEP indisponível ou timeout no Gateway.',
        schema: {
          status: 'error',
          message: 'O serviço de busca de CEP está temporariamente indisponível'
        }
      }
    */
    return addressController.getByCep(req, res, next);
  }
);

export { addressRoutes };

```

Configurar o securityDefinitions no arquivo de Build do Swagger

Para que o botão "Authorize 🔓" apareça na interface do Swagger UI e permita colar o JWT Token, certifique-se de definir a chave securityDefinitions no arquivo que gera o Swagger (normalmente swagger.js ou swagger-builder.ts):

```javascript

// swagger.js (ou arquivo de configuração do swagger-autogen)
const swaggerAutogen = require('swagger-autogen')();

const doc = {
  info: {
    title: 'PokéManager API & Services',
    description: 'Documentação da API com Clean Architecture',
    version: '1.0.0',
  },
  host: 'localhost:3333',
  basePath: '/api/v1',
  schemes: ['http'],
  securityDefinitions: {
    bearerAuth: {
      type: 'apiKey',
      name: 'Authorization',
      in: 'header',
      description: 'Informe o Token JWT no formato: Bearer <seu_token>',
    },
  },
};

const outputFile = './src/infrastructure/http/docs/swagger-output.json';
const endpointsFiles = ['./src/main/app.ts']; // ou './src/infrastructure/http/routes/index.ts'

swaggerAutogen(outputFile, endpointsFiles, doc);

```

Atualizar a Documentação

Para atualizar a documentação do Swagger, execute o arquivo de build do Swagger (normalmente `swagger-generator.ts` ou `swagger.ts`). Isso irá gerar o arquivo `swagger-output.json` atualizado com base nas rotas e comentários Swagger presentes no seu código.


# Segurança Defensiva de APIs & Gestão de Configurações

## Hardening de Borda

O Hardening de Borda é o processo de fortificar os dispositivos que ficam no limite entre a sua rede interna e a internet pública (como roteadores de borda, firewalls e gateways). O principal objetivo é reduzir a superfície de ataque, eliminando serviços desnecessários e aplicando configurações estritas para evitar invasões, abusos ou indisponibilidade da rede.

Na Clean Architecture, a camada de Borda (Edge Layer ou Camada de Entrada) é o primeiro ponto de contato entre a internet aberta e o núcleo do sistema. Hardening de Borda consiste em eliminar vetores de ataque comuns antes que a requisição gaste ciclos de CPU do domínio ou toque no banco de dados.

O OWASP API Security Top 10 é o projeto da OWASP Foundation que cataloga as vulnerabilidades e os riscos mais críticos de segurança em Interfaces de Programação de Aplicações (APIs).

```txt

      REQUISIÇÃO EXTERNA (Hostil / Neutra / Amigável)
                           │
                           ▼
 ┌───────────────────────────────────────────────────┐
 │  1. Helmet (Headers)    -> Camuflagem & Transporte│
 │  2. CORS                -> Isolamento de Origem   │  BARREIRAS
 │  3. Rate Limiting       -> Controle de Frequência │  DE BORDA
 │  4. Input Sanitization  -> Assepsia de Payload    │
 └─────────────────────────┬─────────────────────────┘
                           │  Requisição Legítima e Filtrada
                           ▼
                  Controller & Use Case

```

### 1. Camuflagem e Transporte Seguro: Helmet

O Express, por padrão, expõe cabeçalhos informativos como X-Powered-By: Express. Para um atacante, isso informa a tecnologia exata, permitindo buscar vulnerabilidades específicas conhecidas (CVEs) para aquela versão.

O Helmet atua injetando um conjunto de cabeçalhos de resposta HTTP defensivos:

- HSTS (Strict-Transport-Security): Força o navegador a se comunicar exclusivamente via HTTPS, impedindo ataques de interceptação Man-in-the-Middle (MitM) e downgrade de protocolo (SSL Stripping).

- X-Content-Type-Options: nosniff: Impede que navegadores tentem adivinhar (MIME sniffing) o tipo de arquivo de uma resposta. Se a API responde com JSON, o cliente é obrigado a tratá-lo como JSON, bloqueando a execução de scripts embutidos disfarçados de texto.

- X-Frame-Options: SAMEORIGIN / DENY: Previne ataques de Clickjacking, proibindo que a sua aplicação ou documentação seja incorporada dentro de `<frame>`, `<iframe>` ou `<embed>` em sites de terceiros.

Obs: O clickjacking (ou sequestro de cliques) é uma técnica de ataque cibernético na qual a vítima é induzida a clicar em um botão, link ou elemento oculto ou transparente sobreposto em uma página legítima.

### 2. Controle de Acesso por Origem: CORS (Cross-Origin Resource Sharing)

CORS não é uma ferramenta para proteger a API de ferramentas de linha de comando como curl ou Postman (que não respeitam regras de navegador); CORS é uma instrução para o navegador do usuário.

- O Risco: Sem CORS restritivo (Access-Control-Allow-Origin: *), um site malicioso visitado pelo usuário pode emitir chamadas assíncronas via fetch contra a sua API utilizando a sessão/cookies legítimos do navegador.

- A Solução: Whitelist explícita de domínios confiáveis. Apenas as origens listadas no servidor recebem autorização do navegador para ler as respostas de requisições de origem cruzada.

Obs: Podemos usar em conjunto ferramentas de Geolocalização ou CDNs para liberar o acesso para uma determinada região, por exemplo.

### 3. Mitigação de Força Bruta e DoS: Rate Limiting (OWASP API4:2023 - Unrestricted Resource Consumption)

APIs sem limitação de frequência tornam-se alvos triviais para:

- Ataques de Força Bruta / Credential Stuffing: Robôs testando milhares de combinações de senhas por segundo no endpoint /auth/sessions.

- Exaustão de Recursos (DoS): Requisições em massa sobrecarregando conexões de banco de dados e CPU.

A aplicação divide o controle de taxa em duas camadas:

1. Rate Limiting de Borda Ampla: Protege a API como um todo (ex: 100 requisições a cada 15 minutos por IP).

2. Rate Limiting de Alta Sensibilidade: Focado estritamente em rotas de autenticação, recuperação de senha e emissão de tokens (ex: 5 tentativas a cada 5 minutos por IP).

### 4. Assepsia de Entrada: Sanitização de Payloads (OWASP API8:2023 - Security Misconfiguration / Injections)

Enquanto a validação de esquema (Zod) valida a forma dos dados (tipo, tamanho e formato), a sanitização atua na assepsia semântica:

NoSQL / SQL Injection: Bibliotecas como express-mongo-sanitize removem operadores reservados (como $where, $ e .) que poderiam ser interpretados como comandos se passados acidentalmente para bancos de dados baseados em documentos ou queries dinâmicas.

XSS Refletido / Armazenado: Impede que strings enviadas em campos de texto livre contenham tags como `<script>` ou eventos como onload=alert(), evitando que scripts sejam persistidos e executados na interface de outro cliente.

### Configuração dos Middlewares de Segurança

**Dependências:**

Instalação dos pacotes de segurança e de validação de ambiente:

```bash

npm install helmet cors express-rate-limit express-mongo-sanitize dotenv
npm install -D @types/cors

```

1. Rate Limiting (src/infrastructure/http/middlewares/rate-limiter.ts)

Evita ataques de força bruta no login e mitiga negação de serviço (DoS/DDoS):

```ts

// src/infrastructure/http/middlewares/rate-limiter.ts
import rateLimit from 'express-rate-limit';

// Limitador global para rotas gerais da API
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // Janela de 15 minutos
  max: 100, // Limite de 100 requisições por IP por janela
  standardHeaders: true, // Retorna headers 'RateLimit-*'
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Muitas requisições originadas deste IP. Tente novamente em 15 minutos.',
  },
});

// Limitador estrito para rotas sensíveis (Login / Autenticação)
export const authRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // Janela de 5 minutos
  max: 5, // Apenas 5 tentativas consecutivas antes de bloquear
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Muitas tentativas de autenticação. Tente novamente em 5 minutos.',
  },
});

```

2. Configuração de CORS Restritivo (src/infrastructure/http/config/cors-options.ts)

```ts

// src/infrastructure/http/config/cors-options.ts
import { CorsOptions } from 'cors';
import { env } from '@infrastructure/config/env';

const allowedOrigins = [
  env.FRONTEND_URL, // Origem autorizada (ex: http://localhost:3000)
];

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Permite chamadas sem origin (Swagger local, mobile, curl) ou presentes na whitelist
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origem não permitida pela política de CORS.'));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};

```

3. Configuração dos Headers de Segurança HTTP com Helmet (src/infrastructure/http/config/helmet-options.ts)

O Helmet por padrão já remove o header identificador X-Powered-By e ativa cabeçalhos como nosniff e HSTS. Contudo, em APIs que servem documentação interativa (como o Swagger UI), a diretiva padrão de Content Security Policy (CSP) bloqueia os scripts e estilos embutidos da interface gráfica.

Configuramos uma política sob medida com suporte ao Swagger e proteção contra clickjacking e MIME-sniffing:

```ts

// src/infrastructure/http/config/helmet-options.ts
import { HelmetOptions } from 'helmet';

export const helmetOptions: HelmetOptions = {
  // Oculta a tecnologia do servidor para evitar reconhecimento de exploits do Express
  hidePoweredBy: true,

  // Força HTTPS por 1 ano (incluindo subdomínios e lista de preload do navegador)
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },

  // Impede que a API seja incorporada em <iframe> de sites externos (anti-Clickjacking)
  frameguard: {
    action: 'deny',
  },

  // Força o navegador a respeitar o Content-Type (bloqueia sniffing de MIME types)
  noSniff: true,

  // Content Security Policy flexibilizado exclusivamente para permitir o Swagger UI inline
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"], // Permite scripts de visualização do Swagger
      styleSrc: ["'self'", "'unsafe-inline'"],  // Permite estilos CSS do Swagger
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
};

```

4. Sanitização e Assepsia de Entrada (src/infrastructure/http/middlewares/sanitize-request.ts)

A sanitização atua desarmando payloads maliciosos em req.body, req.params e req.query antes que cheguem aos validadores de schema (Zod) e aos controllers.

Criamos um middleware unificado que combina:

Defesa contra NoSQL/Object Injection (express-mongo-sanitize): Remove operadores proibidos como chaves iniciadas por $ ou com `.`.

Defesa contra XSS (Cross-Site Scripting): Faz a assepsia recursiva de strings contra injeção de tags HTML (`<script>`, `<iframe>`) e manipuladores de eventos (onload=, onerror=).

```ts

// src/infrastructure/http/middlewares/sanitize-request.ts
import { Request, Response, NextFunction } from 'express';
import mongoSanitize from 'express-mongo-sanitize';

/**
 * Remove tags HTML e atributos inline maliciosos de strings.
 */
function sanitizeString(value: string): string {
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove blocos <script>
    .replace(/<[^>]+>/g, '') // Remove tags HTML remanescentes
    .replace(/javascript:/gi, '') // Remove esquemas de pseudo-protocolo
    .replace(/on\w+\s*=/gi, ''); // Remove eventos inline como onload=, onerror=
}

/**
 * Percorre recursivamente o objeto/array aplicando a assepsia de strings.
 */
function deepSanitize(target: unknown): unknown {
  if (typeof target === 'string') {
    return sanitizeString(target);
  }

  if (Array.isArray(target)) {
    return target.map(deepSanitize);
  }

  if (target !== null && typeof target === 'object') {
    const sanitizedObj: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(target)) {
      sanitizedObj[key] = deepSanitize(value);
    }
    return sanitizedObj;
  }

  return target;
}

// 1. Instância do sanitizador NoSQL
const noSqlSanitizer = mongoSanitize({
  replaceWith: '_', // Substitui operadores suspeitos por '_' em vez de quebrar a requisição
});

/**
 * Middleware composto de sanitização profunda (NoSQL + XSS)
 */
export const sanitizeRequest = (req: Request, res: Response, next: NextFunction): void => {
  // Executa primeiro a remoção de operadores reservados de injeção NoSQL/Mongo
  noSqlSanitizer(req, res, () => {
    // Em seguida, aplica a assepsia de tags HTML/XSS nas entradas textuais
    if (req.body && typeof req.body === 'object') {
      req.body = deepSanitize(req.body);
    }

    if (req.query && typeof req.query === 'object') {
      req.query = deepSanitize(req.query) as typeof req.query;
    }

    if (req.params && typeof req.params === 'object') {
      req.params = deepSanitize(req.params) as typeof req.params;
    }

    next();
  });
};

```

Como plugar ambos no src/main/app.ts

```ts

// src/main/app.ts
import 'express-async-errors';
import express, { Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';

// 1. Configurações dos 4 pilares de segurança de borda
import { helmetOptions } from '@infrastructure/http/config/helmet-options';
import { corsOptions } from '@infrastructure/http/config/cors-options';
import { apiRateLimiter, authRateLimiter } from '@infrastructure/http/middlewares/rate-limiter';
import { sanitizeRequest } from '@infrastructure/http/middlewares/sanitize-request';

// Rotas, documentação e tratamento de erros
import { routes } from '@infrastructure/http/routes';
import { errorHandler } from '@infrastructure/http/middlewares/error-handler';
import swaggerFile from '../infrastructure/http/docs/swagger-output.json';

const app: Express = express();

/* -------------------------------------------------------------------------- */
/* [PONTO 1] HEADERS DEFENSIVOS COM HELMET                                    */
/* -------------------------------------------------------------------------- */
// Aplica HSTS, No-Sniff, Frameguard (anti-clickjacking) e libera assets do Swagger
app.use(helmet(helmetOptions));

/* -------------------------------------------------------------------------- */
/* [PONTO 2] ISOLAMENTO DE ORIGEM (CORS RESTRICTIVO)                         */
/* -------------------------------------------------------------------------- */
// Limita o consumo do navegador à whitelist permitida (FRONTEND_URL)
app.use(cors(corsOptions));

/* -------------------------------------------------------------------------- */
/* [PONTO 3] RATE LIMITING GLOBAL (ANTI-DOS)                                  */
/* -------------------------------------------------------------------------- */
// Limita requisições por IP na borda antes de alocar memória com parse de body
app.use('/api', apiRateLimiter);

/* -------------------------------------------------------------------------- */
/* BODY PARSERS COM LIMITE DE CARGA                                           */
/* -------------------------------------------------------------------------- */
// Evita exaustão de buffer com payloads gigantescos
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

/* -------------------------------------------------------------------------- */
/* [PONTO 4] SANITIZAÇÃO DE ENTRADA (ANTI-XSS & ANTI-NOSQL INJECTION)         */
/* -------------------------------------------------------------------------- */
// Remove operadores de injeção ($ e .) e higieniza tags HTML em body, query e params
app.use(sanitizeRequest);

/* -------------------------------------------------------------------------- */
/* DOCUMENTAÇÃO DA API (SWAGGER UI)                                           */
/* -------------------------------------------------------------------------- */
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerFile));

/* -------------------------------------------------------------------------- */
/* [PONTO 3.B] RATE LIMITING ESTRITO PARA ENDPOINTS SENSÍVEIS (ANTI-BRUTE)    */
/* -------------------------------------------------------------------------- */
// Limita tentativas consecutivas de autenticação a no máximo 5 requisições por janela
app.use('/api/v1/auth/sessions', authRateLimiter);
app.use('/api/v1/auth/refresh-token', authRateLimiter);

/* -------------------------------------------------------------------------- */
/* ROTEAMENTO PRINCIPAL                                                       */
/* -------------------------------------------------------------------------- */
app.use('/api/v1', routes);

/* -------------------------------------------------------------------------- */
/* TRATAMENTO GLOBAL DE EXCEÇÕES                                              */
/* -------------------------------------------------------------------------- */
app.use(errorHandler);

export { app };

```

Por que esta ordem é fundamental?

- helmet() no topo: Garante que até respostas rejeitadas nas camadas seguintes (como um 403 do CORS ou um 429 de Rate Limit) já saiam do servidor com os headers de segurança corretos e sem o cabeçalho X-Powered-By: Express.

- apiRateLimiter antes do express.json(): Se um atacante enviar milhares de requisições de 10 megabytes para derrubar o servidor, o rate limiter rejeitará a chamada no nível do IP com status 429 Too Many Requests antes que o Node.js gaste memória convertendo strings para objetos JSON.

- express.json({ limit: '10kb' }) com cota explícita: Evita ataques de exaustão de buffer por payloads intencionalmente gigantescos.

- mongoSanitize() logo após os parsers: A assepsia precisa ser aplicada assim que o req.body existir, para que qualquer middleware subsequente (como o validador Zod ou os Controllers) já receba dados desarmados.

- errorHandler no final absoluto: Qualquer erro lançado em middlewares anteriores ou dentro dos Controllers é capturado aqui, evitando vazamento de stack traces do servidor para o cliente final.

## Gestão de Segredos & Validação de Ambiente com Zod

Configurações e segredos de infraestrutura (chaves JWT, credenciais de banco, URLs de serviços terceiros) não devem ser embutidos no código-fonte. O princípio III do [The Twelve-Factor App](https://12factor.net/pt_br/) determina a separação rígida entre código e configuração.

```txt

 ┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
 │   .env.example  │       │      .env       │       │    env.ts       │
 │   (Contrato)    │ ────► │ (Valores Reais) │ ────► │  (Parse Zod)    │
 │ (Versionado Git)│       │ (Git Ignored)   │       │ (Fail-Fast Boot)│
 └─────────────────┘       └─────────────────┘       └────────┬────────┘
                                                              │
                                      ┌───────────────────────┴───────────────────────┐
                                      │                                               │
                                      ▼                                               ▼
                                 [ Sucesso ]                                     [ Falha ]
                            Tipagem Segura (Autocomplete)              process.exit(1) com Relatório

```

### 1. O Risco de Falhas Silenciosas em Tempo de Execução (Runtime)

O Node.js expõe variáveis de ambiente através de process.env. No entanto, process.env apresenta três fragilidades graves:

1. Tipagem Fraca: Todas as variáveis em process.env são tratadas como string | undefined.

2. Falhas Tardiás (Late-Fails): Se a variável JWT_SECRET for esquecida no arquivo .env, o servidor sobe normalmente sem erros. A falha só ocorrerá horas depois, no primeiro login de um usuário, disparando um erro 500 em produção.

3. Conversões Manuais Inconsistentes: Variáveis como PORT=3333 chegam como texto ("3333"), exigindo conversões manuais espalhadas pelo código com risco de valores NaN.

### 2. O Princípio do Fail-Fast no Boot

O padrão Fail-Fast estabelece que, se o ambiente não possui as pré-condições necessárias para operar de forma segura e íntegra, o processo deve ser abortado imediatamente durante a inicialização, antes mesmo de abrir a porta HTTP ou escutar conexões.

Ao utilizar o Zod para validar o process.env:

- Validação Estrutural: O Zod verifica obrigatoriedade, tamanho mínimo (ex: JWT_SECRET com no mínimo 32 caracteres para impedir chaves fracas), URLs válidas e enums de ambiente (NODE_ENV).

- Coerção Segura: Tipos numéricos como PORT são convertidos de forma determinística via z.coerce.number().

- Imutabilidade e Previsibilidade: O objeto exportado env é congelado, validado e completamente tipado, eliminando acessos diretos e desprotegidos ao process.env no restante da aplicação.

### 3. Anatomia do .env.example

.env.example funciona como uma especificação contratual de infraestrutura. Ele:

- É obrigatoriamente versionado no repositório Git.

- Não contém senhas, chaves privadas ou credenciais reais de produção.

- Documenta todas as variáveis necessárias para que novos desenvolvedores e esteiras de CI/CD saibam exatamente quais parâmetros precisam ser fornecidos para instanciar a API.

Arquivo versionado no Git com todos os nomes de variáveis necessários (sem valores confidenciais):

```txt

# Configurações do Servidor
NODE_ENV=development
PORT=3333

# Banco de Dados
DATABASE_URL="postgresql://user:password@localhost:5432/manager_db?schema=public"

# Segurança e JWT
JWT_SECRET="chave_secreta_longa_com_no_minimo_32_caracteres_aleatorios"
JWT_EXPIRES_IN="15m"

# Integrações & Gateways
VIA_CEP_BASE_URL="https://viacep.com.br/ws"
FRONTEND_URL="http://localhost:3000"

```

### B. Validador de Schema com Zod (src/infrastructure/config/env.ts)

```ts

// src/infrastructure/config/env.ts
import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3333),
  DATABASE_URL: z.string().url('DATABASE_URL deve ser uma URL válida de conexão'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET deve ter no mínimo 32 caracteres para segurança adequada'),
  JWT_EXPIRES_IN: z.string().default('15m'),
  VIA_CEP_BASE_URL: z.string().url().default('https://viacep.com.br/ws'),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
});

// Faz o parsing das variáveis do process.env
const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error('❌ Variáveis de ambiente inválidas ou ausentes:');
  console.error(JSON.stringify(_env.error.format(), null, 2));

  // Encerra imediatamente o processo caso a configuração falhe (Fail-Fast)
  process.exit(1);
}

export const env = _env.data;

```
