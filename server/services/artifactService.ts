import { type PipelineArtifact, type InsertPipelineArtifact, type GitLabJob, type ArtifactDownloadInfo } from "@shared/schema";
import { storage } from "../storage";
import { getJobsForPipeline, downloadArtifact } from "../utils/gitlab";
import { saveArtifactFile, extractZipFile, findVariablesFile, extractBaseImageVersion, checkIfArtifactExists, deleteZipFile } from "../utils/artifacts";
import { patchRequestService } from "./patchRequestService";
import path from "path";
import config from "../config";

export class ArtifactService {
  async getAllArtifacts(): Promise<PipelineArtifact[]> {
    return await storage.getAllArtifacts();
  }

  async getArtifactByPipelineId(pipelineId: string): Promise<PipelineArtifact | undefined> {
    return await storage.getArtifactByPipelineId(pipelineId);
  }

  async createArtifact(artifactData: InsertPipelineArtifact): Promise<PipelineArtifact> {
    return await storage.createArtifact(artifactData);
  }

  async getArtifactDownloadInfo(pipelineId: string): Promise<ArtifactDownloadInfo[]> {
    const jobs = await getJobsForPipeline(pipelineId);
    const artifactJobs = jobs.filter((job: GitLabJob) => job.status === 'success');

    const downloadInfos: ArtifactDownloadInfo[] = [];

    for (const job of artifactJobs) {
      try {
        // Check if job has artifacts by attempting to get artifact info
        const artifactResponse = await fetch(`${config.gitlab.url}/api/v4/projects/${config.gitlab.projectId}/jobs/${job.id}/artifacts`, {
          method: 'HEAD',
          headers: {
            'Authorization': `Bearer ${config.gitlab.token}`,
          },
        });

        if (artifactResponse.ok) {
          downloadInfos.push({
            jobId: job.id,
            jobName: job.name,
            artifacts: [], // We don't have detailed artifact info from HEAD request
            downloadUrl: `${config.gitlab.url}/api/v4/projects/${config.gitlab.projectId}/jobs/${job.id}/artifacts`,
          });
        }
      } catch (error) {
        console.log(`No artifacts found for job ${job.id}:`, error);
      }
    }

    return downloadInfos;
  }

  async downloadAndProcessArtifact(pipelineId: string): Promise<{ success: boolean; message: string; baseImageVersion?: string }> {
    try {
      // Check if artifact already exists
      const existingArtifact = await storage.getArtifactByPipelineId(pipelineId);
      if (existingArtifact) {
        return { success: true, message: 'Artifact already exists' };
      }

      // Check if file already downloaded
      const alreadyDownloaded = await checkIfArtifactExists(pipelineId);
      if (alreadyDownloaded) {
        return { success: true, message: 'Artifact file already downloaded' };
      }

      console.log(`🔄 Downloading artifact for pipeline ${pipelineId}...`);

      // Get jobs for pipeline
      const jobs = await getJobsForPipeline(pipelineId);
      const successfulJobs = jobs.filter((job: GitLabJob) => job.status === 'success');

      if (successfulJobs.length === 0) {
        return { success: false, message: 'No successful jobs found' };
      }

      // Try to download artifacts from the first successful job
      let artifactData: ArrayBuffer | null = null;
      let sourceJobId: number | null = null;

      for (const job of successfulJobs) {
        try {
          artifactData = await downloadArtifact(job.id);
          sourceJobId = job.id;
          break;
        } catch (error) {
          console.log(`No artifacts in job ${job.id}, trying next job...`);
          continue;
        }
      }

      if (!artifactData || !sourceJobId) {
        return { success: false, message: 'No artifacts found in any successful job' };
      }

      // Save artifact file
      const artifactPath = await saveArtifactFile(pipelineId, artifactData);
      console.log(`✅ Downloaded artifact to ${artifactPath}`);

      // Extract the artifact
      const extractDir = path.join(config.storage.artifactsDownloadDir, pipelineId, 'extracted');
      console.log('🔄 Extracting artifact...');
      await extractZipFile(artifactPath, extractDir);
      console.log(`✅ Extracted artifact to ${extractDir}`);

      // Delete the zip file after successful extraction
      await deleteZipFile(artifactPath);

      // Look for variables file
      const variablesFile = await findVariablesFile(extractDir);
      let baseImageVersion: string | null = null;

      if (variablesFile) {
        console.log(`📄 Found variables file: ${variablesFile}`);
        baseImageVersion = await extractBaseImageVersion(variablesFile);
        
        if (baseImageVersion) {
          console.log(`✅ Found base image version: ${baseImageVersion}`);
          
          // Update all patch requests with this pipeline ID
          const allRequests = await storage.getAllPatchRequests();
          for (const request of allRequests) {
            if (request.gitlabPipelineId === pipelineId) {
              await patchRequestService.updateBaseImageVersion(request.id, baseImageVersion);
            }
          }
        }
      }

      // Store artifact info in our storage
      await this.createArtifact({
        pipelineId,
        artifactData: JSON.stringify({
          jobId: sourceJobId,
          downloadPath: artifactPath,
          extractPath: extractDir,
          variablesFile,
          baseImageVersion,
        }),
      });

      return {
        success: true,
        message: baseImageVersion 
          ? `Artifact downloaded and base image version found: ${baseImageVersion}`
          : 'Artifact downloaded but no base image version found',
        baseImageVersion: baseImageVersion || undefined,
      };

    } catch (error) {
      console.error('Error downloading/processing artifact:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }

  async autoFetchArtifactsForCompletedPipeline(pipelineId: string): Promise<string | null> {
    try {
      console.log(`🔄 Auto-fetching artifacts for completed pipeline ${pipelineId}`);
      const result = await this.downloadAndProcessArtifact(pipelineId);
      
      if (result.success && result.baseImageVersion) {
        console.log(`✅ Auto-fetched artifacts and found base image version: ${result.baseImageVersion}`);
        return result.baseImageVersion;
      }
      
      return null;
    } catch (error) {
      console.error(`Error auto-fetching artifacts for pipeline ${pipelineId}:`, error);
      return null;
    }
  }
}

export const artifactService = new ArtifactService();