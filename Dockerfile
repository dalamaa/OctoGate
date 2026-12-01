FROM node:20-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY backend ./backend
COPY prototype ./prototype
COPY tsconfig.json ./tsconfig.json
RUN npm run build
RUN mkdir -p dist/prototype && cp -R prototype/. dist/prototype/
ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000
CMD ["node", "dist/backend/src/server.js"]
