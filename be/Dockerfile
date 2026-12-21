# ==========================================
# STAGE 1: SETUP
# ==========================================
FROM node:22-alpine AS base
ENV NODE_ENV=development
WORKDIR /app
COPY be/package*.json ./
RUN npm ci --foreground-scripts
COPY be/ .
COPY shared/vendor-knowledge ./shared/vendor-knowledge
EXPOSE 4000
CMD ["npm", "run", "dev"]

# ==========================================
# STAGE 2: BUILDER
# ==========================================
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=base /app /app
RUN npm run build

# ==========================================
# STAGE 3: RUNNER
# ==========================================
FROM node:22-alpine AS runner
ENV NODE_ENV=production
WORKDIR /app
RUN chown -R node:node /app
USER node
COPY --chown=node:node be/package*.json ./
RUN npm ci --omit=dev --foreground-scripts
COPY --chown=node:node --from=builder /app/dist ./dist
COPY --chown=node:node --from=builder /app/shared/vendor-knowledge ./shared/vendor-knowledge
EXPOSE 4000
CMD ["node", "dist/index.js"]