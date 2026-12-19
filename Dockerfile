FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY build.mjs ./
COPY src/ ./src/
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=4317
RUN install -d -m 0700 -o node -g node /app/data
COPY --from=build /app/dist/ ./dist/
COPY src/inventory.mjs ./src/
COPY server.mjs ./
USER node
EXPOSE 4317
HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/').then(response => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"]
CMD ["node", "server.mjs", "--container"]
