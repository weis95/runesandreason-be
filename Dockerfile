FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install -g pnpm@11.29.0 && pnpm install --frozen-lockfile --prod --ignore-scripts

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production DATABASE_CA_FILE=/app/rds.pem
ADD --chmod=0444 https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem /app/rds.pem
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json ./
COPY dist ./dist
COPY scripts/admin-setup.mjs scripts/migrate.mjs ./scripts/
COPY src/config/env.ts ./src/config/
COPY src/course/owner-setup.ts ./src/course/
COPY src/database ./src/database
USER node
EXPOSE 3001
CMD ["node", "dist/main.js"]
