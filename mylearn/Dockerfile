# Build frontend + chạy API trong 1 image (API phục vụ luôn client/dist)
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY client/package.json client/
COPY server/package.json server/
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
COPY client/package.json client/
COPY server/package.json server/
RUN npm ci --omit=dev -w server
COPY server ./server
COPY --from=build /app/client/dist ./client/dist
EXPOSE 4000
USER node
CMD ["node", "server/src/index.js"]
