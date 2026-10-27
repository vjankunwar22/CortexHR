# One image recipe, three targets: docker build --target api|worker|web
FROM node:24-alpine AS build
RUN corepack enable
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile && pnpm --filter @repo/db generate && pnpm build

FROM node:24-alpine AS api
WORKDIR /app
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages/db/node_modules ./packages/db/node_modules
CMD ["node", "dist/index.mjs"]

FROM api AS worker
COPY --from=build /app/apps/worker/dist ./dist

FROM nginx:alpine AS web
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
