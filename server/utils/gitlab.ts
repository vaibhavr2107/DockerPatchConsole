import config from "../config";

export async function validateGitLabToken(): Promise<boolean> {
  console.log("🔍 Validating GitLab token permissions...");
  
  try {
    // Check if we can access the project
    const projectResponse = await fetch(`${config.gitlab.url}/api/v4/projects/${config.gitlab.projectId}`, {
      headers: {
        'Authorization': `Bearer ${config.gitlab.token}`,
      },
    });

    if (!projectResponse.ok) {
      throw new Error(`Cannot access project: ${projectResponse.status}`);
    }

    const project = await projectResponse.json();
    console.log(`✅ Project access confirmed: ${project.name}`);

    // Check user permissions on the project
    const userResponse = await fetch(`${config.gitlab.url}/api/v4/user`, {
      headers: {
        'Authorization': `Bearer ${config.gitlab.token}`,
      },
    });

    if (!userResponse.ok) {
      throw new Error(`Cannot get user info: ${userResponse.status}`);
    }

    const user = await userResponse.json();
    console.log(`✅ Token validated for user: ${user.username}`);

    // Check project member permissions
    const memberResponse = await fetch(`${config.gitlab.url}/api/v4/projects/${config.gitlab.projectId}/members/${user.id}`, {
      headers: {
        'Authorization': `Bearer ${config.gitlab.token}`,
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

export async function triggerGitLabPipeline(variables: Record<string, string>) {
  // First, try creating pipeline with variables (requires higher permissions)
  try {
    const response = await fetch(`${config.gitlab.url}/api/v4/projects/${config.gitlab.projectId}/pipeline`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.gitlab.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ref: 'main',
        variables: Object.entries(variables).map(([key, value]) => ({
          key,
          value,
          variable_type: 'env_var'
        }))
      }),
    });

    if (response.ok) {
      const pipeline = await response.json();
      console.log(`✅ Pipeline created with variables: ${pipeline.id}`);
      return pipeline;
    } else {
      const errorData = await response.json();
      console.log(`Pipeline with variables failed (${response.status}):`, errorData);
      
      // Check if it's a permissions error
      if (response.status === 400 && errorData.message?.base?.includes('Insufficient permissions')) {
        console.log("⚠️  Falling back to basic pipeline creation without variables...");
        // Fall through to basic pipeline creation
      } else {
        throw new Error(`Pipeline creation failed: ${JSON.stringify(errorData)}`);
      }
    }
  } catch (error) {
    console.log("Pipeline with variables failed:", error);
    console.log("⚠️  Falling back to basic pipeline creation without variables...");
  }

  // Fallback: Create basic pipeline without variables
  const basicResponse = await fetch(`${config.gitlab.url}/api/v4/projects/${config.gitlab.projectId}/pipeline`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.gitlab.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ref: 'main'
    }),
  });

  if (!basicResponse.ok) {
    const errorData = await basicResponse.json();
    throw new Error(`Basic pipeline creation failed: ${JSON.stringify(errorData)}`);
  }

  const pipeline = await basicResponse.json();
  console.log("✅ Basic pipeline created successfully - variables will need to be set via GitLab CI/CD settings");
  return pipeline;
}

export async function getPipelineStatus(pipelineId: string) {
  const response = await fetch(`${config.gitlab.url}/api/v4/projects/${config.gitlab.projectId}/pipelines/${pipelineId}`, {
    headers: {
      'Authorization': `Bearer ${config.gitlab.token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to get pipeline status: ${response.status}`);
  }

  return await response.json();
}

export async function getJobsForPipeline(pipelineId: string) {
  const response = await fetch(`${config.gitlab.url}/api/v4/projects/${config.gitlab.projectId}/pipelines/${pipelineId}/jobs`, {
    headers: {
      'Authorization': `Bearer ${config.gitlab.token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to get jobs for pipeline: ${response.status}`);
  }

  return await response.json();
}

export async function downloadArtifact(jobId: number): Promise<ArrayBuffer> {
  const response = await fetch(`${config.gitlab.url}/api/v4/projects/${config.gitlab.projectId}/jobs/${jobId}/artifacts`, {
    headers: {
      'Authorization': `Bearer ${config.gitlab.token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to download artifact: ${response.status}`);
  }

  return await response.arrayBuffer();
}