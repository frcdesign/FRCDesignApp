# The renderer Container's image, built from the repo root (wrangler.jsonc's `image_build_context`) so it can copy
# fs/src. Dockerfile.dockerignore keeps the context to what is copied here.
FROM node:22-slim

WORKDIR /app
COPY containers/renderer/package.json containers/renderer/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

COPY fs/src fs/src
# The preview mesh's format, which fs/src/cli/part-preview.ts imports
COPY src/backend/features/previews/contract.ts src/backend/features/previews/contract.ts
COPY containers/renderer/server.ts containers/renderer/server.ts

ENV NODE_ENV=production
EXPOSE 8080
USER node
CMD ["node", "--import", "tsx", "containers/renderer/server.ts"]
