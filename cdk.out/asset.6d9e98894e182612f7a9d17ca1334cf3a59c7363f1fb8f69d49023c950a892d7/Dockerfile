# Multi-stage build for product-service
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
WORKDIR /app

# Copy package.json and package-lock.json
COPY services/product-service/package.json* ./

# Install dependencies
RUN npm ci --only=production

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app

# Copy source code
COPY services/product-service/ ./
COPY tsconfig.json ../

# Install all dependencies (including dev dependencies)
RUN npm ci || npm install

# Build the application
RUN npm run build || npx tsc

# Production image, copy all the files and run the application
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

# Create a non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nodejs

# Copy the built application
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/*.json ./

USER nodejs

EXPOSE 3001

ENV PORT 3001

CMD ["node", "dist/index.js"]