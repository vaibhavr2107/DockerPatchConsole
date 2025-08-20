import express, { type Request, Response, NextFunction } from "express";
import https from "https";
import fs from "fs";
import { registerRoutes } from "./routes/index";
import { setupVite, serveStatic, log } from "./vite";
import config from "./config/index";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Check for TLS configuration and start HTTPS server if available
  const canStartHttps = config.tls.certPath && config.tls.keyPath;
  
  if (canStartHttps) {
    try {
      // Check if TLS files exist
      if (fs.existsSync(config.tls.certPath!) && fs.existsSync(config.tls.keyPath!)) {
        const tlsOptions = {
          cert: fs.readFileSync(config.tls.certPath!),
          key: fs.readFileSync(config.tls.keyPath!),
        };
        
        const httpsServer = https.createServer(tlsOptions, app);
        httpsServer.listen(config.tls.httpsPort, config.host, () => {
          log(`🔒 HTTPS server running on port ${config.tls.httpsPort}`);
          log(`🔗 Access via: https://${config.host}:${config.tls.httpsPort}`);
        });
      } else {
        log(`⚠️  TLS files not found - falling back to HTTP mode`);
        startHttpServer();
      }
    } catch (error) {
      log(`❌ Failed to start HTTPS server: ${error}`);
      log(`⚠️  Falling back to HTTP mode`);
      startHttpServer();
    }
  } else {
    startHttpServer();
  }
  
  function startHttpServer() {
    // ALWAYS serve the app on the port specified in the environment variable PORT
    // Other ports are firewalled. Default to 5000 if not specified.
    // this serves both the API and the client.
    // It is the only port that is not firewalled.
    server.listen({
      port: config.port,
      host: config.host,
      reusePort: true,
    }, () => {
      log(`🌐 HTTP server running on port ${config.port}`);
      log(`🔗 Access via: http://${config.host}:${config.port}`);
    });
  }
})();
