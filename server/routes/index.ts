import type { Express } from "express";
import { createServer, type Server } from "http";
import { patchRequestRoutes } from "./patchRequestRoutes";
import { artifactRoutes } from "./artifactRoutes";
import { validateGitLabToken } from "../utils/gitlab";

export async function registerRoutes(app: Express): Promise<Server> {
  // Validate GitLab token on startup
  await validateGitLabToken();

  // Register API routes
  app.use("/api/gitlab/docker-patch", patchRequestRoutes);
  app.use("/api/gitlab/artifacts", artifactRoutes);

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({
      success: true,
      message: "Server is running",
      timestamp: new Date().toISOString(),
    });
  });

  const httpServer = createServer(app);
  return httpServer;
}