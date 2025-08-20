import { Request, Response } from "express";
import { artifactService } from "../services/artifactService";

export class ArtifactController {
  async getAllArtifacts(req: Request, res: Response) {
    try {
      const artifacts = await artifactService.getAllArtifacts();
      
      res.json({
        success: true,
        artifacts,
      });
    } catch (error) {
      console.error("Error fetching artifacts:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch artifacts",
      });
    }
  }

  async getArtifactByPipelineId(req: Request, res: Response) {
    try {
      const { pipelineId } = req.params;
      
      const artifact = await artifactService.getArtifactByPipelineId(pipelineId);
      
      if (!artifact) {
        res.status(404).json({
          success: false,
          error: "Artifact not found",
        });
        return;
      }

      res.json({
        success: true,
        artifact,
      });
    } catch (error) {
      console.error("Error fetching artifact:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch artifact",
      });
    }
  }

  async getArtifactDownloadInfo(req: Request, res: Response) {
    try {
      const { pipelineId } = req.params;
      
      const downloadInfo = await artifactService.getArtifactDownloadInfo(pipelineId);
      
      res.json({
        success: true,
        downloads: downloadInfo,
      });
    } catch (error) {
      console.error("Error fetching artifact download info:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch download info",
      });
    }
  }

  async downloadAndProcessArtifact(req: Request, res: Response) {
    try {
      const { pipelineId } = req.params;
      
      const result = await artifactService.downloadAndProcessArtifact(pipelineId);
      
      if (result.success) {
        res.json({
          success: true,
          message: result.message,
          baseImageVersion: result.baseImageVersion,
        });
      } else {
        res.status(500).json({
          success: false,
          error: result.message,
        });
      }
    } catch (error) {
      console.error("Error downloading/processing artifact:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Failed to process artifact",
      });
    }
  }
}

export const artifactController = new ArtifactController();