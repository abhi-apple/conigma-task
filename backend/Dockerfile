FROM node:20-alpine

WORKDIR /app

COPY package.json pnpm-lock.yaml* ./
RUN corepack enable && pnpm install --frozen-lockfile

COPY tsconfig.json ./
COPY src ./src

RUN pnpm run build

EXPOSE 4000

CMD ["sh", "-c", "node dist/worker.js & node dist/server.js"]
