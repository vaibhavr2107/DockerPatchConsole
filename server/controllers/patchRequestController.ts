import { Request, Response } from "express";
import { z } from "zod";
import { triggerPatchSchema } from "@shared/schema";
import { patchRequestService } from "../services/patchRequestService";
import { artifactService } from "../services/artifactService";

export class PatchRequestController {
  async createPatchRequest(req: Request, res: Response) {
    try {
      // Validate request body
      const validatedData = triggerPatchSchema.parse(req.body);
      
      const result = await patchRequestService.createPatchRequest(validatedData);
      
      res.json({
        success: true,
        id: result.request.id,
        pipelineId: result.pipelineId,
        request: result.request,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          error: "Validation failed",
          details: error.errors,
        });
      } else {
        console.error("Error creating patch request:", error);
        res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : "Failed to create patch request",
        });
      }
    }
  }

  async getAllPatchRequests(req: Request, res: Response) {
    try {
      const requests = await patchRequestService.getAllPatchRequests();
      
      res.json({
        success: true,
        requests,
      });
    } catch (error) {
      console.error("Error fetching patch requests:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch patch requests",
      });
    }
  }

  async getPatchRequestStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      
      const result = await patchRequestService.checkPipelineStatus(id);
      
      if (!result) {
        res.status(404).json({
          success: false,
          error: "Patch request not found or no pipeline ID",
        });
        return;
      }

      // Auto-fetch artifacts if pipeline is completed
      if (result.gitlabStatus.status === 'success' && result.request.gitlabPipelineId) {
        const baseImageVersion = await artifactService.autoFetchArtifactsForCompletedPipeline(
          result.request.gitlabPipelineId
        );
        
        if (baseImageVersion) {
          // Refresh the request data to include the updated base image version
          const updatedRequest = await patchRequestService.getPatchRequestById(id);
          if (updatedRequest) {
            result.request = updatedRequest;
          }
        }
      }

      res.json({
        success: true,
        id: result.request.id,
        status: result.request.status,
        gitlabStatus: result.gitlabStatus.status,
        gitlabPipelineId: result.request.gitlabPipelineId,
        baseImageVersion: result.request.baseImageVersion,
        webUrl: result.gitlabStatus.web_url,
        request: result.request,
      });
    } catch (error) {
      console.error("Error checking patch request status:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Failed to check status",
      });
    }
  }

  async retriggerPatchRequest(req: Request, res: Response) {
    try {
      const { id } = req.params;
      
      const result = await patchRequestService.retriggerPipeline(id);
      
      if (!result) {
        res.status(404).json({
          success: false,
          error: "Patch request not found",
        });
        return;
      }

      res.json({
        success: true,
        id: result.request.id,
        pipelineId: result.pipelineId,
        message: "Pipeline retriggered successfully",
        request: result.request,
      });
    } catch (error) {
      console.error("Error retriggering patch request:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Failed to retrigger pipeline",
      });
    }
  }

  async triggerAllPipelines(req: Request, res: Response) {
    try {
      const result = await patchRequestService.triggerAllPipelines();
      
      res.json({
        success: true,
        message: `Triggered ${result.success} pipelines successfully, ${result.failed} failed`,
        summary: {
          success: result.success,
          failed: result.failed,
          total: result.success + result.failed,
        },
        results: result.results,
      });
    } catch (error) {
      console.error("Error triggering all pipelines:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Failed to trigger pipelines",
      });
    }
  }

  async fetchArtifacts(req: Request, res: Response) {
    try {
      const { id } = req.params;
      
      // Get the patch request to find the pipeline ID
      const patchRequest = await patchRequestService.getPatchRequestById(id);
      
      if (!patchRequest || !patchRequest.gitlabPipelineId) {
        res.status(404).json({
          success: false,
          error: "Patch request not found or no pipeline ID",
        });
        return;
      }

      const result = await artifactService.downloadAndProcessArtifact(patchRequest.gitlabPipelineId);
      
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
      console.error("Error fetching artifacts:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch artifacts",
      });
    }
  }
}

export const patchRequestController = new PatchRequestController();