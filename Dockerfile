# Single-stage Docker build for Base Image Patching Automation Dashboard
FROM node:20-alpine

# Create non-root user for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 appuser

# Set working directory
WORKDIR /app

# Copy package files and install dependencies
COPY package.json package-lock.json* ./
RUN npm ci && npm cache clean --force

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Create data directories for storage
RUN mkdir -p data/artifacts data/requests && chown -R appuser:nodejs data

# Create directory for TLS certificates (optional)
RUN mkdir -p certs && chown -R appuser:nodejs certs

# Change ownership of all files to appuser
RUN chown -R appuser:nodejs /app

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