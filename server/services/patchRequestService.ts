import { type PatchRequest, type InsertPatchRequest, type TriggerPatchRequest } from "@shared/schema";
import { storage } from "../storage";
import { triggerGitLabPipeline, getPipelineStatus } from "../utils/gitlab";

export class PatchRequestService {
  async createPatchRequest(requestData: TriggerPatchRequest): Promise<{ request: PatchRequest; pipelineId: string }> {
    // Prepare GitLab pipeline variables
    const variables = {
      SERVICE_NAME: requestData.serviceName,
      USERNAME: requestData.username,
      PASSWORD: Buffer.from(requestData.password).toString('base64'),
      DOCKERFILE_PATH: requestData.dockerfilePath,
      BOB_NUMBER: requestData.bobNumber,
    };

    // Trigger GitLab pipeline
    const pipeline = await triggerGitLabPipeline(variables);

    // Create patch request in storage
    const insertData: InsertPatchRequest = {
      serviceName: requestData.serviceName,
      username: requestData.username,
      password: Buffer.from(requestData.password).toString('base64'),
      dockerfilePath: requestData.dockerfilePath,
      bobNumber: requestData.bobNumber,
    };

    const request = await storage.createPatchRequest(insertData);

    // Update with GitLab pipeline ID
    const updatedRequest = await storage.updatePatchRequest(request.id, {
      gitlabPipelineId: pipeline.id.toString(),
    });

    return {
      request: updatedRequest!,
      pipelineId: pipeline.id.toString(),
    };
  }

  async getAllPatchRequests(): Promise<PatchRequest[]> {
    return await storage.getAllPatchRequests();
  }

  async getPatchRequestById(id: string): Promise<PatchRequest | undefined> {
    return await storage.getPatchRequest(id);
  }

  async updatePatchRequestStatus(id: string, status: string, gitlabStatus?: string): Promise<PatchRequest | undefined> {
    const updates: Partial<PatchRequest> = { status };
    
    // Map GitLab status to our internal status
    if (gitlabStatus) {
      switch (gitlabStatus) {
        case 'success':
          updates.status = 'completed';
          break;
        case 'failed':
        case 'canceled':
          updates.status = 'failed';
          break;
        case 'running':
        case 'pending':
          updates.status = 'in_progress';
          break;
        default:
          updates.status = 'in_progress';
      }
    }

    return await storage.updatePatchRequest(id, updates);
  }

  async checkPipelineStatus(id: string): Promise<{ request: PatchRequest; gitlabStatus: any } | null> {
    const request = await storage.getPatchRequest(id);
    if (!request || !request.gitlabPipelineId) {
      return null;
    }

    try {
      const pipelineStatus = await getPipelineStatus(request.gitlabPipelineId);
      
      // Update our local status based on GitLab status
      await this.updatePatchRequestStatus(id, request.status, pipelineStatus.status);
      
      const updatedRequest = await storage.getPatchRequest(id);
      
      return {
        request: updatedRequest!,
        gitlabStatus: pipelineStatus,
      };
    } catch (error) {
      console.error(`Error checking pipeline status for ${id}:`, error);
      return null;
    }
  }

  async retriggerPipeline(id: string): Promise<{ request: PatchRequest; pipelineId: string } | null> {
    const request = await storage.getPatchRequest(id);
    if (!request) {
      return null;
    }

    // Prepare variables from existing request
    const variables = {
      SERVICE_NAME: request.serviceName,
      USERNAME: request.username,
      PASSWORD: request.password, // Already base64 encoded
      DOCKERFILE_PATH: request.dockerfilePath,
      BOB_NUMBER: request.bobNumber,
    };

    try {
      const pipeline = await triggerGitLabPipeline(variables);
      
      // Update request with new pipeline ID and reset status
      const updatedRequest = await storage.updatePatchRequest(id, {
        gitlabPipelineId: pipeline.id.toString(),
        status: 'in_progress',
      });

      return {
        request: updatedRequest!,
        pipelineId: pipeline.id.toString(),
      };
    } catch (error) {
      console.error(`Error retriggering pipeline for ${id}:`, error);
      return null;
    }
  }

  async triggerAllPipelines(): Promise<{ success: number; failed: number; results: any[] }> {
    const requests = await storage.getAllPatchRequests();
    const results = [];
    let successCount = 0;
    let failedCount = 0;

    for (const request of requests) {
      try {
        const result = await this.retriggerPipeline(request.id);
        if (result) {
          results.push({ id: request.id, success: true, pipelineId: result.pipelineId });
          successCount++;
        } else {
          results.push({ id: request.id, success: false, error: 'Failed to retrigger pipeline' });
          failedCount++;
        }
      } catch (error) {
        results.push({ id: request.id, success: false, error: error instanceof Error ? error.message : 'Unknown error' });
        failedCount++;
      }
    }

    return { success: successCount, failed: failedCount, results };
  }

  async updateBaseImageVersion(id: string, version: string): Promise<PatchRequest | undefined> {
    return await storage.updateBaseImageVersion(id, version);
  }

  async updatePatchRequest(id: string, updates: Partial<PatchRequest>): Promise<PatchRequest | undefined> {
    return await storage.updatePatchRequest(id, updates);
  }

  async deletePatchRequest(id: string): Promise<boolean> {
    return await storage.deletePatchRequest(id);
  }
}

export const patchRequestService = new PatchRequestService();