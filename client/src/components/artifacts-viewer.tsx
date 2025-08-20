import { useQuery } from "@tanstack/react-query";
import { Package, Download, ExternalLink, FileText, Clock } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ArtifactData {
  pipelineId: string;
  patchRequestId: string;
  jobs?: Array<{
    jobId: number;
    jobName: string;
    jobStatus: string;
    stage: string;
    webUrl: string;
    artifacts: any[];
    downloadUrl: string;
    hasArtifacts: boolean;
  }>;
  totalJobs?: number;
  jobsWithArtifacts?: number;
  // Properties for auto-fetched artifacts
  autoFetched?: boolean;
  jobId?: number;
  jobName?: string;
  baseImageVersion?: string;
}

interface Artifact {
  id: string;
  pipelineId: string;
  artifactData: ArtifactData | string; // Can be string from DB or parsed object
  fetchedAt: string;
}

interface ArtifactsResponse {
  success: boolean;
  artifacts: Artifact[];
}

export default function ArtifactsViewer() {
  const { data, isLoading, error } = useQuery<ArtifactsResponse>({
    queryKey: ["/api/gitlab/artifacts"],
  });

  // Parse artifact data if it's a string (from database)
  const artifacts = (data?.artifacts || []).map(artifact => ({
    ...artifact,
    artifactData: typeof artifact.artifactData === 'string' 
      ? JSON.parse(artifact.artifactData) 
      : artifact.artifactData
  }));

  if (error) {
    return (
      <Card className="mt-8">
        <CardHeader>
          <div className="flex items-center">
            <Package className="h-5 w-5 text-red-600 mr-2" />
            <h2 className="text-lg font-medium text-gray-900">Pipeline Artifacts</h2>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-red-500">
            Error loading artifacts: {error instanceof Error ? error.message : 'Unknown error'}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className="mt-8">
        <CardHeader>
          <div className="flex items-center">
            <Package className="h-5 w-5 text-green-600 mr-2" />
            <h2 className="text-lg font-medium text-gray-900">Pipeline Artifacts</h2>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">Loading artifacts...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mt-8">
      <CardHeader className="px-6 py-4 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <div className="flex items-center">
            <Package className="h-5 w-5 text-green-600 mr-2" />
            <h2 className="text-lg font-medium text-gray-900">Pipeline Artifacts</h2>
          </div>
          <span className="text-sm text-gray-500">{artifacts.length} artifact collections</span>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {artifacts.length === 0 ? (
          <div className="px-6 py-8 text-center text-gray-500">
            No artifacts fetched yet. Complete some pipelines and fetch their artifacts to see them here.
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {artifacts.map((artifact) => (
              <div key={artifact.id} className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-sm font-medium text-gray-900">
                      Pipeline: {artifact.pipelineId}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">
                      Request ID: {artifact.artifactData?.patchRequestId || 'N/A'}
                    </p>
                    <div className="flex items-center mt-2 text-xs text-gray-500">
                      <Clock className="h-3 w-3 mr-1" />
                      Fetched: {new Date(artifact.fetchedAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline" className="text-xs">
                      {artifact.artifactData?.jobsWithArtifacts || (artifact.artifactData?.autoFetched ? 1 : 0)} / {artifact.artifactData?.totalJobs || (artifact.artifactData?.autoFetched ? 1 : 0)} jobs with artifacts
                    </Badge>
                  </div>
                </div>

                {/* Handle both data structures: jobs array (detailed) and auto-fetched (simple) */}
                {artifact.artifactData?.jobs && Array.isArray(artifact.artifactData.jobs) && artifact.artifactData.jobs.length > 0 ? (
                  <div className="space-y-3">
                    {artifact.artifactData.jobs.map((job: any) => (
                      <div key={job.jobId} className="bg-gray-50 rounded-lg p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2">
                              <h4 className="text-sm font-medium text-gray-900">{job.jobName}</h4>
                              <Badge 
                                variant={job.jobStatus === 'success' ? 'default' : 'secondary'}
                                className="text-xs"
                              >
                                {job.jobStatus}
                              </Badge>
                              <span className="text-xs text-gray-500">Stage: {job.stage}</span>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">Job ID: {job.jobId}</p>
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              asChild
                              className="text-xs"
                            >
                              <a
                                href={job.downloadUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Download className="h-3 w-3 mr-1" />
                                Download
                              </a>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              asChild
                              className="text-xs"
                            >
                              <a
                                href={job.webUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="h-3 w-3 mr-1" />
                                View Job
                              </a>
                            </Button>
                          </div>
                        </div>
                        
                        {job.artifacts && Array.isArray(job.artifacts) && job.artifacts.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-gray-200">
                            <h5 className="text-xs font-medium text-gray-700 mb-2">Artifact Files:</h5>
                            <div className="space-y-1">
                              {job.artifacts.map((file: any, index: number) => (
                                <div key={index} className="flex items-center text-xs text-gray-600">
                                  <FileText className="h-3 w-3 mr-1" />
                                  <span className="font-mono">{file.filename || `artifact-${index + 1}`}</span>
                                  {file.size && (
                                    <span className="ml-2 text-gray-500">({file.size} bytes)</span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : artifact.artifactData?.autoFetched ? (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h4 className="text-sm font-medium text-gray-900">{artifact.artifactData.jobName}</h4>
                          <Badge variant="default" className="text-xs">
                            Auto-fetched
                          </Badge>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">Job ID: {artifact.artifactData.jobId}</p>
                        {artifact.artifactData.baseImageVersion && (
                          <p className="text-xs text-blue-600 mt-1">
                            Base Image Version: {artifact.artifactData.baseImageVersion}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4 text-gray-500 text-sm">
                    No jobs with artifacts found for this pipeline.
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}