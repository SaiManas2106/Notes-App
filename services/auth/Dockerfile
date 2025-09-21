# services/auth/Dockerfile
FROM node:20-alpine AS base
WORKDIR /app
# Copy manifest(s)
COPY package.json package-lock.json* ./
# Use npm install (no lockfile required)
RUN npm install --omit=dev
# Copy source
COPY src ./src
EXPOSE 4000
ENV NODE_ENV=production
CMD ["node", "src/index.js"]
