# Build stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
COPY server/package.json ./server/
COPY client/package.json ./client/
RUN npm install --workspaces
COPY . .
RUN cd client && npx vite build
RUN cd server && npx tsc

# Production stage
FROM node:20-alpine
WORKDIR /app

COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/server/package.json ./server/
COPY --from=builder /app/server/prisma ./server/prisma
COPY --from=builder /app/server/node_modules ./server/node_modules
COPY --from=builder /app/client/dist ./client/dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./

# Create uploads directory
RUN mkdir -p /app/server/uploads

EXPOSE 3001

ENV NODE_ENV=production
ENV DATABASE_URL="file:./prisma/dev.db"

CMD ["sh", "-c", "cd server && npx prisma migrate deploy && node dist/server.js"]
