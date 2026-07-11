# ---- deps: instala as dependências (com dev, precisa delas para o build) ----
FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache openssl
COPY package.json package-lock.json ./
RUN npm ci

# ---- builder: gera o Prisma Client (binário Linux) e o build de produção ----
FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
# NEXT_PUBLIC_* precisa existir no momento do build — o Next.js embute esses
# valores no bundle do cliente, não lê em runtime como as demais env vars.
ARG NEXT_PUBLIC_APP_URL
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL

RUN npx prisma generate
RUN npm run build

# ---- runner: imagem final que roda em produção ----
FROM node:20-alpine AS runner
WORKDIR /app
RUN apk add --no-cache openssl

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY docker-entrypoint.sh ./docker-entrypoint.sh

# Volume persistente para o arquivo SQLite (ver spec.md — "1 container,
# volume persistente para o arquivo SQLite").
RUN mkdir -p /app/data && chown -R nextjs:nodejs /app/data /app/.next
VOLUME /app/data

USER nextjs
EXPOSE 3000

ENTRYPOINT ["sh", "docker-entrypoint.sh"]
