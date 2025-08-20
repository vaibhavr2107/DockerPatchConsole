import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { triggerPatchSchema } from "@shared/schema";
import { z } from "zod";

// GitLab API configuration
const GITLAB_URL = process.env.GITLAB_URL || "https://gitlab.com";
const GITLAB_TOKEN = process.env.GITLAB_TOKEN || "glpat-YQqq1InjkqWW2XCH61WM1m86MQp1OmhxaHhqCw.01.120ji42l3";
const GITLAB_PROJECT_ID = process.env.GITLAB_PROJECT_ID || "73472795";

async function validateGitLabToken() {
  console.log("🔍 Validating GitLab token permissions...");
  
  try {
    // Check if we can access the project
    const projectResponse = await fetch(`${GITLAB_URL}/api/v4/projects/${GITLAB_PROJECT_ID}`, {
      headers: {
        'Authorization': `Bearer ${GITLAB_TOKEN}`,
      },
    });

    if (!projectResponse.ok) {
      throw new Error(`Cannot access project: ${projectResponse.status}`);
    }

    const project = await projectResponse.json();
    console.log(`✅ Project access confirmed: ${project.name}`);

    // Check user permissions on the project
    const userResponse = await fetch(`${GITLAB_URL}/api/v4/user`, {
      headers: {
        'Authorization': `Bearer ${GITLAB_TOKEN}`,
      },
    });

    if (!userResponse.ok) {
      throw new Error(`Cannot get user info: ${userResponse.status}`);
    }

    const user = await userResponse.json();
    console.log(`✅ Token validated for user: ${user.username}`);

    // Check project member permissions
    const memberResponse = await fetch(`${GITLAB_URL}/api/v4/projects/${GITLAB_PROJECT_ID}/members/${user.id}`, {
      headers: {
        'Authorization': `Bearer ${GITLAB_TOKEN}`,
      },
    });

    if (memberResponse.ok) {
      const member = await memberResponse.json();
      console.log(`✅ Access level: ${member.access_level} (30=Developer, 40=Maintainer, 50=Owner)`);
      
      if (member.access_level < 40) {
        console.log("❌ Token needs Maintainer (40) or Owner (50) access level to set pipeline variables");
        return false;
      }
    }

    console.log("✅ GitLab token validation successful - ready to trigger pipelines");
    return true;

  } catch (error) {
    console.error("❌ GitLab token validation failed:", error);
    return false;
  }
}

async function triggerGitLabPipeline(variables: Record<string, string>) {
  // First, try creating pipeline with variables (requires higher permissions)
  try {
    const response = await fetch(`${GITLAB_URL}/api/v4/projects/${GITLAB_PROJECT_ID}/pipeline`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GITLAB_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ref: 'main',
        variables: Object.entries(variables).map(([key, value]) => ({
          key,
          value,
          variable_type: 'env_var',
        })),
      }),
    });

    if (response.ok) {
      return await response.json();
    }

    // If pipeline creation with variables fails due to permissions, fall back to basic pipeline
    const errorData = await response.text();
    console.log(`Pipeline with variables failed (${response.status}): ${errorData}`);
    
    if (response.status === 400 && errorData.includes('Insufficient permissions')) {
      console.log('⚠️  Falling back to basic pipeline creation without variables...');
      
      // Create a basic pipeline without variables
      const basicResponse = await fetch(`${GITLAB_URL}/api/v4/projects/${GITLAB_PROJECT_ID}/pipeline`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GITLAB_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ref: 'main',
        }),
      });

      if (!basicResponse.ok) {
        const basicErrorText = await basicResponse.text();
        throw new Error(`GitLab API error (basic pipeline): ${basicResponse.status} ${basicErrorText}`);
      }

      const basicResult = await basicResponse.json();
      console.log('✅ Basic pipeline created successfully - variables will need to be set via GitLab CI/CD settings');
      return basicResult;
    }
    
    throw new Error(`GitLab API error: ${response.status} ${errorData}`);
  } catch (error) {
    console.error('Pipeline creation failed:', error);
    throw error;
  }
}

async function getGitLabPipelineStatus(pipelineId: string) {
  const response = await fetch(`${GITLAB_URL}/api/v4/projects/${GITLAB_PROJECT_ID}/pipelines/${pipelineId}`, {
    headers: {
      'Authorization': `Bearer ${GITLAB_TOKEN}`,
    },
  });

  if (!response.ok) {
    throw new Error(`GitLab API error: ${response.status}`);
  }

  return await response.json();
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Validate GitLab token on startup
  await validateGitLabToken();

  // Add validation endpoint
  app.get("/api/gitlab/validate", async (req, res) => {
    try {
      const isValid = await validateGitLabToken();
      res.json({ 
        success: true, 
        valid: isValid,
        message: isValid ? "GitLab token is valid and has required permissions" : "GitLab token validation failed - check console for details"
      });
    } catch (error) {
      res.json({ 
        success: false, 
        valid: false, 
        message: error instanceof Error ? error.message : "Validation error"
      });
    }
  });

  // Trigger Docker patch pipeline
  app.post("/api/gitlab/docker-patch", async (req, res) => {
    try {
      const validatedData = triggerPatchSchema.parse(req.body);
      
      // Encode password to base64
      const encodedPassword = Buffer.from(validatedData.password).toString('base64');
      
      // Create patch request in storage
      const patchRequest = await storage.createPatchRequest({
        ...validatedData,
        password: encodedPassword,
      });

      // Prepare GitLab pipeline variables
      const pipelineVariables = {
        SERVICE_NAME: validatedData.serviceName,
        USERNAME: validatedData.username,
        PASSWORD: encodedPassword,
        DOCKERFILE_PATH: validatedData.dockerfilePath,
        BOB_NUMBER: validatedData.bobNumber,
        PATCH_REQUEST_ID: patchRequest.id,
      };

      try {
        // Trigger GitLab pipeline
        const gitlabResponse = await triggerGitLabPipeline(pipelineVariables);
        
        // Update patch request with GitLab pipeline ID
        const updatedRequest = await storage.updatePatchRequest(patchRequest.id, {
          gitlabPipelineId: gitlabResponse.id.toString(),
        });

        res.json({
          success: true,
          id: patchRequest.id,
          gitlabPipelineId: gitlabResponse.id,
          gitlabWebUrl: gitlabResponse.web_url,
        });
      } catch (gitlabError) {
        // Update status to failed if GitLab trigger fails
        await storage.updatePatchRequest(patchRequest.id, {
          status: "failed",
        });
        
        console.error("GitLab pipeline trigger failed:", gitlabError);
        throw gitlabError;
      }
    } catch (error) {
      console.error("Error triggering patch pipeline:", error);
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: "Validation error",
          errors: error.errors,
        });
      }
      
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  // Get patch request status
  app.get("/api/gitlab/docker-patch/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const patchRequest = await storage.getPatchRequest(id);
      
      if (!patchRequest) {
        return res.status(404).json({
          success: false,
          message: "Patch request not found",
        });
      }

      let gitlabStatus = null;
      let webUrl = null;

      // If we have a GitLab pipeline ID, check its status
      if (patchRequest.gitlabPipelineId) {
        try {
          const gitlabResponse = await getGitLabPipelineStatus(patchRequest.gitlabPipelineId);
          gitlabStatus = gitlabResponse.status;
          webUrl = gitlabResponse.web_url;
          
          // Update local status based on GitLab status
          let localStatus = patchRequest.status;
          if (gitlabStatus === 'success') {
            localStatus = 'completed';
          } else if (gitlabStatus === 'failed') {
            localStatus = 'failed';
          } else if (gitlabStatus === 'running' || gitlabStatus === 'pending') {
            localStatus = 'in_progress';
          }
          
          // Update if status changed
          if (localStatus !== patchRequest.status) {
            await storage.updatePatchRequest(id, { status: localStatus });
            patchRequest.status = localStatus;
          }
        } catch (gitlabError) {
          console.error("Error fetching GitLab pipeline status:", gitlabError);
        }
      }

      res.json({
        success: true,
        id: patchRequest.id,
        status: patchRequest.status,
        gitlabPipelineId: patchRequest.gitlabPipelineId,
        gitlabStatus,
        webUrl,
        serviceName: patchRequest.serviceName,
        bobNumber: patchRequest.bobNumber,
        dockerfilePath: patchRequest.dockerfilePath,
        timestamp: patchRequest.timestamp,
      });
    } catch (error) {
      console.error("Error getting patch status:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  // Get all patch requests
  app.get("/api/gitlab/docker-patch", async (req, res) => {
    try {
      const requests = await storage.getAllPatchRequests();
      
      // Sort by timestamp (newest first)
      const sortedRequests = requests.sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      
      res.json({
        success: true,
        requests: sortedRequests.map(request => ({
          id: request.id,
          serviceName: request.serviceName,
          bobNumber: request.bobNumber,
          dockerfilePath: request.dockerfilePath,
          status: request.status,
          gitlabPipelineId: request.gitlabPipelineId,
          timestamp: request.timestamp,
        })),
      });
    } catch (error) {
      console.error("Error getting patch requests:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  // Retrigger pipeline
  app.post("/api/gitlab/docker-patch/:id/retrigger", async (req, res) => {
    try {
      const { id } = req.params;
      const patchRequest = await storage.getPatchRequest(id);
      
      if (!patchRequest) {
        return res.status(404).json({
          success: false,
          message: "Patch request not found",
        });
      }

      // Prepare GitLab pipeline variables
      const pipelineVariables = {
        SERVICE_NAME: patchRequest.serviceName,
        USERNAME: patchRequest.username,
        PASSWORD: patchRequest.password, // Already base64 encoded
        DOCKERFILE_PATH: patchRequest.dockerfilePath,
        BOB_NUMBER: patchRequest.bobNumber,
        PATCH_REQUEST_ID: patchRequest.id,
      };

      // Trigger new GitLab pipeline
      const gitlabResponse = await triggerGitLabPipeline(pipelineVariables);
      
      // Update patch request
      await storage.updatePatchRequest(id, {
        gitlabPipelineId: gitlabResponse.id.toString(),
        status: "in_progress",
      });

      res.json({
        success: true,
        id: patchRequest.id,
        gitlabPipelineId: gitlabResponse.id,
        gitlabWebUrl: gitlabResponse.web_url,
      });
    } catch (error) {
      console.error("Error retriggering pipeline:", error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  // Trigger all pipelines
  app.post("/api/gitlab/docker-patch/trigger-all", async (req, res) => {
    try {
      const allRequests = await storage.getAllPatchRequests();
      const results: any[] = [];
      let successCount = 0;
      let failedCount = 0;

      // Process each request
      for (const patchRequest of allRequests) {
        try {
          // Prepare GitLab pipeline variables
          const pipelineVariables = {
            SERVICE_NAME: patchRequest.serviceName,
            USERNAME: patchRequest.username,
            PASSWORD: patchRequest.password, // Already base64 encoded
            DOCKERFILE_PATH: patchRequest.dockerfilePath,
            BOB_NUMBER: patchRequest.bobNumber,
            PATCH_REQUEST_ID: patchRequest.id,
          };

          // Trigger GitLab pipeline
          const gitlabResponse = await triggerGitLabPipeline(pipelineVariables);
          
          // Update patch request with new GitLab pipeline ID
          await storage.updatePatchRequest(patchRequest.id, {
            gitlabPipelineId: gitlabResponse.id.toString(),
            status: 'in_progress',
          });

          results.push({
            id: patchRequest.id,
            serviceName: patchRequest.serviceName,
            success: true,
            gitlabPipelineId: gitlabResponse.id,
            gitlabWebUrl: gitlabResponse.web_url,
          });
          successCount++;
        } catch (error) {
          // Update status to failed if GitLab trigger fails
          await storage.updatePatchRequest(patchRequest.id, {
            status: "failed",
          });
          
          results.push({
            id: patchRequest.id,
            serviceName: patchRequest.serviceName,
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
          });
          failedCount++;
          console.error(`Failed to trigger pipeline for ${patchRequest.serviceName}:`, error);
        }
      }

      res.json({
        success: true,
        message: `Triggered pipelines for ${successCount} requests, ${failedCount} failed`,
        totalRequests: allRequests.length,
        successCount,
        failedCount,
        results,
      });
    } catch (error) {
      console.error("Error triggering all pipelines:", error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  // Fetch and store pipeline artifacts
  app.post("/api/gitlab/docker-patch/:id/fetch-artifacts", async (req, res) => {
    try {
      const { id } = req.params;
      const patchRequest = await storage.getPatchRequest(id);
      
      if (!patchRequest) {
        return res.status(404).json({
          success: false,
          message: "Patch request not found",
        });
      }

      if (!patchRequest.gitlabPipelineId) {
        return res.status(400).json({
          success: false,
          message: "No GitLab pipeline ID found for this request",
        });
      }

      // Check if we already have artifacts for this pipeline
      const existingArtifact = await storage.getArtifactByPipelineId(patchRequest.gitlabPipelineId);
      if (existingArtifact) {
        return res.json({
          success: true,
          message: "Artifacts already fetched",
          artifact: existingArtifact,
        });
      }

      // Get pipeline jobs
      const jobsResponse = await fetch(`${GITLAB_URL}/api/v4/projects/${GITLAB_PROJECT_ID}/pipelines/${patchRequest.gitlabPipelineId}/jobs`, {
        headers: {
          'Authorization': `Bearer ${GITLAB_TOKEN}`,
        },
      });

      if (!jobsResponse.ok) {
        throw new Error(`Failed to fetch pipeline jobs: ${jobsResponse.status}`);
      }

      const jobs = await jobsResponse.json();
      const artifactData: any[] = [];

      // Process each job to find artifacts
      for (const job of jobs) {
        try {
          // Check if job has artifacts
          const artifactsResponse = await fetch(`${GITLAB_URL}/api/v4/projects/${GITLAB_PROJECT_ID}/jobs/${job.id}/artifacts`, {
            method: 'HEAD',
            headers: {
              'Authorization': `Bearer ${GITLAB_TOKEN}`,
            },
          });

          if (artifactsResponse.ok) {
            // Get artifact info
            const artifactInfoResponse = await fetch(`${GITLAB_URL}/api/v4/projects/${GITLAB_PROJECT_ID}/jobs/${job.id}`, {
              headers: {
                'Authorization': `Bearer ${GITLAB_TOKEN}`,
              },
            });

            if (artifactInfoResponse.ok) {
              const jobDetails = await artifactInfoResponse.json();
              
              artifactData.push({
                jobId: job.id,
                jobName: job.name,
                jobStatus: job.status,
                stage: job.stage,
                webUrl: job.web_url,
                artifacts: jobDetails.artifacts || [],
                downloadUrl: `${GITLAB_URL}/api/v4/projects/${GITLAB_PROJECT_ID}/jobs/${job.id}/artifacts`,
                hasArtifacts: true,
              });
            }
          }
        } catch (jobError) {
          console.error(`Error checking artifacts for job ${job.id}:`, jobError);
          // Continue with other jobs even if one fails
        }
      }

      // Store artifact data
      const artifact = await storage.createArtifact({
        pipelineId: patchRequest.gitlabPipelineId,
        artifactData: JSON.stringify({
          pipelineId: patchRequest.gitlabPipelineId,
          patchRequestId: id,
          jobs: artifactData,
          totalJobs: jobs.length,
          jobsWithArtifacts: artifactData.length,
        }),
      });

      res.json({
        success: true,
        message: `Found artifacts in ${artifactData.length} out of ${jobs.length} jobs`,
        artifact,
        artifactData: JSON.parse(artifact.artifactData),
      });
    } catch (error) {
      console.error("Error fetching pipeline artifacts:", error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  // Get all stored artifacts
  app.get("/api/gitlab/artifacts", async (req, res) => {
    try {
      const artifacts = await storage.getAllArtifacts();
      
      const processedArtifacts = artifacts.map(artifact => ({
        ...artifact,
        artifactData: JSON.parse(artifact.artifactData),
      }));

      res.json({
        success: true,
        artifacts: processedArtifacts,
      });
    } catch (error) {
      console.error("Error getting artifacts:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  // Get artifacts for specific pipeline
  app.get("/api/gitlab/artifacts/:pipelineId", async (req, res) => {
    try {
      const { pipelineId } = req.params;
      const artifact = await storage.getArtifactByPipelineId(pipelineId);
      
      if (!artifact) {
        return res.status(404).json({
          success: false,
          message: "No artifacts found for this pipeline",
        });
      }

      res.json({
        success: true,
        artifact: {
          ...artifact,
          artifactData: JSON.parse(artifact.artifactData),
        },
      });
    } catch (error) {
      console.error("Error getting pipeline artifacts:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
