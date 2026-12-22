# Web container: builds the Vue website and serves it with Caddy, which also forwards /api/*
# to the API container (see deploy/Caddyfile). nginx on the server handles HTTPS in front of it.

# 1. Build the website
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Served at the root of its own domain (GitHub Pages builds use /pss_cambodia_website/).
ENV BASE_PATH=/
RUN npm run build

# 2. Serve it
FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
