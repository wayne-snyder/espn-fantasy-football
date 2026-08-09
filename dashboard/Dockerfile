# Stage 1: build the React app
FROM node:20-alpine AS builder

WORKDIR /app

COPY dashboard/package.json dashboard/package-lock.json* ./
RUN npm install

COPY dashboard/ .
RUN npm run build

# Stage 2: serve with nginx (tiny, fast, reliable)
FROM nginx:alpine

# Serve built assets
COPY --from=builder /app/dist /usr/share/nginx/html

# Custom nginx config: serve the SPA correctly (all routes -> index.html)
# and expose /reports/ from the shared volume
COPY dashboard/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 3000
