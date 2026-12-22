FROM node:22-alpine AS base

ARG NODE_ENV
ARG NEXT_PUBLIC_API_URL
ARG NEXT_GOOGLE_CLIENT_ID
ARG NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
ENV NODE_ENV=${NODE_ENV:-development}
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL:-http://backend:4000/api}
ENV NEXT_GOOGLE_CLIENT_ID=$NEXT_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=$NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY

RUN apk add --no-cache libc6-compat

WORKDIR /app
COPY fe/package*.json ./
RUN npm ci --foreground-scripts

COPY fe/ .
COPY shared/vendor-knowledge ./shared/vendor-knowledge

EXPOSE 3000
CMD ["npm", "start"]

FROM node:22-alpine AS builder

ARG NEXT_PUBLIC_API_URL
ARG NEXT_GOOGLE_CLIENT_ID
ARG NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
ENV NODE_ENV=production
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL:-http://backend:4000/api}
ENV NEXT_GOOGLE_CLIENT_ID=$NEXT_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=$NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY

WORKDIR /app
COPY --from=base /app /app
RUN npm run build

FROM node:22-alpine AS runner

ARG NEXT_PUBLIC_API_URL
ARG NEXT_GOOGLE_CLIENT_ID
ARG NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
ENV NODE_ENV=production
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL:-http://backend:4000/api}
ENV NEXT_GOOGLE_CLIENT_ID=$NEXT_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=$NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY

WORKDIR /app
RUN chown -R node:node /app
USER node
COPY --chown=node:node --from=builder /app/.next/standalone ./
COPY --chown=node:node --from=builder /app/.next/static ./.next/static
COPY --chown=node:node --from=builder /app/public ./public
COPY --chown=node:node --from=builder /app/shared/vendor-knowledge ./shared/vendor-knowledge
EXPOSE 3000
CMD ["node", "server.js"]
