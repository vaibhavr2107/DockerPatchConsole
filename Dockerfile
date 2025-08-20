# Multi-stage Docker build for Base Image Patching Automation Dashboard
FROM node:20-alpine AS base

# Set working directory
WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json package-lock.json* ./
RUN npm ci --only=production && npm cache clean --force

# Copy source code
COPY . .

# Build stage
FROM base AS builder

# Install all dependencies (including dev dependencies)
RUN npm ci

# Build the application
RUN npm run build

# Production stage
FROM node:20-alpine AS runner

# Create non-root user for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 appuser

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json package-lock.json* ./

# Install only production dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy built application from builder stage
COPY --from=builder --chown=appuser:nodejs /app/dist ./dist
COPY --from=builder --chown=appuser:nodejs /app/client/dist ./client/dist

# Copy server source files
COPY --chown=appuser:nodejs server ./server
COPY --chown=appuser:nodejs shared ./shared

# Create data directories for storage
RUN mkdir -p data/artifacts data/requests && chown -R appuser:nodejs data

# Create directory for TLS certificates (optional)
RUN mkdir -p certs && chown -R appuser:nodejs certs

# Switch to non-root user
USER appuser

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "const http = require('http'); http.get('http://localhost:5000/api/health', (res) => { if (res.statusCode === 200) process.exit(0); else process.exit(1); }).on('error', () => process.exit(1));"

# Expose ports
# 5000 for HTTP (development/fallback)
# 8443 for HTTPS (production with TLS)
EXPOSE 5000 8443

# Environment variables
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=5000
ENV HTTPS_PORT=8443

# Start the application
CMD ["npm", "start"]