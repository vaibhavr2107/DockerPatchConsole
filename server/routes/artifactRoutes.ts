import { Router } from "express";
import { artifactController } from "../controllers/artifactController";

export const artifactRoutes = Router();

// GET /api/gitlab/artifacts - Get all artifacts
artifactRoutes.get("/", artifactController.getAllArtifacts.bind(artifactController));

// GET /api/gitlab/artifacts/:pipelineId - Get artifact by pipeline ID
artifactRoutes.get("/:pipelineId", artifactController.getArtifactByPipelineId.bind(artifactController));

// GET /api/gitlab/artifacts/:pipelineId/download-info - Get artifact download information
artifactRoutes.get("/:pipelineId/download-info", artifactController.getArtifactDownloadInfo.bind(artifactController));

// POST /api/gitlab/artifacts/:pipelineId/download - Download and process artifact
artifactRoutes.post("/:pipelineId/download", artifactController.downloadAndProcessArtifact.bind(artifactController));