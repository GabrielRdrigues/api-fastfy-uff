# Estágio 1: só as dependências de produção
FROM node:24-alpine AS deps
WORKDIR /app
# OpenSSL é usado pelo motor do Prisma no Alpine
RUN apk add --no-cache openssl
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Estágio 2: instala tudo, gera o Prisma Client e compila TS -> JS
FROM node:24-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json ./
COPY prisma ./prisma
COPY scripts ./scripts
COPY src ./src
# A URL é só para o prisma generate; nada conecta no banco durante o build.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npm run build

# Estágio 3: imagem final, sem código TS, testes nem devDependencies
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl

# --chown já copia como usuário node (um chown -R depois duplicaria o node_modules na imagem)
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/prisma ./prisma
COPY --chown=node:node package.json ./

USER node

EXPOSE 3333

# Aplica as migrations e sobe a API. O exec deixa o node como processo principal,
# assim ele recebe o SIGTERM e faz o graceful shutdown.
CMD ["sh", "-c", "npx prisma migrate deploy && exec node dist/src/main/server.js"]
