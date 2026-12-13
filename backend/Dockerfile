# ==========================================
# Stage 1: Install dependencies
# ==========================================

FROM node:24-bookworm-slim AS dependencies

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci


# ==========================================
# Stage 2: Build TypeScript application
# ==========================================

FROM dependencies AS build

WORKDIR /app

COPY . .

RUN npm run build


# ==========================================
# Stage 3: Database migration and seed tools
# ==========================================

FROM build AS migration

CMD ["npm", "run", "db:migrate"]


# ==========================================
# Stage 4: Production dependencies
# ==========================================

FROM dependencies AS production-dependencies

RUN npm prune --omit=dev


# ==========================================
# Stage 5: Production runtime
# ==========================================

FROM node:24-bookworm-slim AS production

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000

COPY --from=production-dependencies --chown=node:node \
    /app/node_modules ./node_modules

COPY --from=build --chown=node:node \
    /app/dist ./dist

COPY --chown=node:node package.json ./

USER node

EXPOSE 5000

CMD ["node", "dist/server.js"]