# Stage 1: Build the React + Vite app
FROM node:20-alpine AS builder

WORKDIR /app

ARG VITE_SOCKET_URL=http://localhost:4000
ENV VITE_SOCKET_URL=$VITE_SOCKET_URL

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Serve static files with Nginx
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]