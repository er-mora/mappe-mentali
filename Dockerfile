# syntax=docker/dockerfile:1

# --- Build ---
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build

# --- Runtime ---
FROM nginx:1.29-alpine AS runtime

LABEL org.opencontainers.image.title="Orbita" \
      org.opencontainers.image.description="Mappe mentali tridimensionali nel browser" \
      org.opencontainers.image.source="https://github.com/er-mora/mappe-mentali" \
      org.opencontainers.image.licenses="GPL-3.0-or-later"

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
COPY LICENSE /usr/share/nginx/html/LICENSE

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
