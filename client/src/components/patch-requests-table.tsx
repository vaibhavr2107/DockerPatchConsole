import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, List, Info, RotateCcw, Box, ExternalLink, Download, Archive } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import StatusBadge from "@/components/ui/status-badge";

interface PatchRequest {
  id: string;
  serviceName: string;
  bobNumber: string;
  dockerfilePath: string;
  status: string;
  gitlabPipelineId?: string;
  baseImageVersion?: string;
  timestamp: string;
}

interface PatchRequestsResponse {
  success: boolean;
  requests: PatchRequest[];
}

export default function PatchRequestsTable() {
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery<PatchRequestsResponse>({
    queryKey: ["/api/gitlab/docker-patch"],
  });

  const checkStatusMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("GET", `/api/gitlab/docker-patch/${id}/status`);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Status Updated",
        description: `Pipeline status: ${data.status}`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/gitlab/docker-patch"] });
    },
    onError: (error) => {
      toast({
        title: "Error Checking Status",
        description: error instanceof Error ? error.message : "Failed to check status",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setRefreshingId(null);
    },
  });

  const retriggerMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("POST", `/api/gitlab/docker-patch/${id}/retrigger`);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Pipeline Retriggered",
        description: `New pipeline started for request ${data.id}`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/gitlab/docker-patch"] });
    },
    onError: (error) => {
      toast({
        title: "Error Retriggering Pipeline",
        description: error instanceof Error ? error.message : "Failed to retrigger pipeline",
        variant: "destructive",
      });
    },
  });

  const triggerAllMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/gitlab/docker-patch/trigger-all");
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "All Pipelines Triggered",
        description: `${data.successCount} pipelines started successfully, ${data.failedCount} failed`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/gitlab/docker-patch"] });
    },
    onError: (error) => {
      toast({
        title: "Error Triggering All Pipelines",
        description: error instanceof Error ? error.message : "Failed to trigger all pipelines",
        variant: "destructive",
      });
    },
  });

  const handleCheckStatus = (id: string) => {
    setRefreshingId(id);
    checkStatusMutation.mutate(id);
  };

  const handleRetrigger = (id: string) => {
    retriggerMutation.mutate(id);
  };

  const handleTriggerAll = () => {
    triggerAllMutation.mutate();
  };

  const fetchArtifactsMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("POST", `/api/gitlab/docker-patch/${id}/fetch-artifacts`);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Artifacts Fetched",
        description: `${data.message}`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/gitlab/docker-patch"] });
    },
    onError: (error) => {
      toast({
        title: "Error Fetching Artifacts",
        description: error instanceof Error ? error.message : "Failed to fetch artifacts",
        variant: "destructive",
      });
    },
  });

  const handleFetchArtifacts = (id: string) => {
    fetchArtifactsMutation.mutate(id);
  };

  const requests = data?.requests || [];

  return (
    <Card>
      <CardHeader className="px-6 py-4 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <div className="flex items-center">
            <List className="h-5 w-5 text-blue-600 mr-2" />
            <h2 className="text-lg font-medium text-gray-900">Patch Requests History</h2>
          </div>
          <div className="flex items-center space-x-3">
            <Button
              variant="default"
              size="sm"
              onClick={handleTriggerAll}
              disabled={triggerAllMutation.isPending || requests.length === 0}
              className="inline-flex items-center"
            >
              <RotateCcw className={`h-4 w-4 mr-1 ${triggerAllMutation.isPending ? 'animate-spin' : ''}`} />
              {triggerAllMutation.isPending ? 'Triggering...' : 'Trigger All Pipelines'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isLoading}
              className="inline-flex items-center"
            >
              <RefreshCw className={`h-4 w-4 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <span className="text-sm text-gray-500">{requests.length} total requests</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ID
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Service Name
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  BOB Number
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Base Image Version
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Timestamp
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.length === 0 && !isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="px-6 py-8 text-center text-gray-500">
                    No patch requests found. Create your first patch request using the form above.
                  </TableCell>
                </TableRow>
              ) : (
                requests.map((request) => (
                  <TableRow key={request.id} className="hover:bg-gray-50">
                    <TableCell className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                      {request.id.slice(0, 8)}...
                    </TableCell>
                    <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <Box className="h-4 w-4 text-blue-500 mr-2" />
                        {request.serviceName}
                      </div>
                    </TableCell>
                    <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {request.bobNumber}
                    </TableCell>
                    <TableCell className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge status={request.status} />
                    </TableCell>
                    <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <Badge variant={request.baseImageVersion && request.baseImageVersion !== "NA" ? "default" : "secondary"}>
                        {request.baseImageVersion || "NA"}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(request.timestamp).toLocaleString()}
                    </TableCell>
                    <TableCell className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCheckStatus(request.id)}
                        disabled={refreshingId === request.id}
                        className="inline-flex items-center text-xs bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                      >
                        <Info className="h-3 w-3 mr-1" />
                        {refreshingId === request.id ? "Checking..." : "Status"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRetrigger(request.id)}
                        disabled={request.status === "in_progress" || retriggerMutation.isPending}
                        className="inline-flex items-center text-xs bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100 disabled:bg-gray-50 disabled:text-gray-500 disabled:border-gray-200"
                      >
                        <RotateCcw className="h-3 w-3 mr-1" />
                        {request.status === "in_progress" ? "Running" : "Retrigger"}
                      </Button>
                      {request.status === "completed" && request.gitlabPipelineId && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleFetchArtifacts(request.id)}
                          disabled={fetchArtifactsMutation.isPending}
                          className="inline-flex items-center text-xs bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                        >
                          <Archive className="h-3 w-3 mr-1" />
                          {fetchArtifactsMutation.isPending ? "Fetching..." : "Artifacts"}
                        </Button>
                      )}
                      {request.gitlabPipelineId && (
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                          className="inline-flex items-center text-xs bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                        >
                          <a
                            href={`https://gitlab.com/your-project/-/pipelines/${request.gitlabPipelineId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="h-3 w-3 mr-1" />
                            GitLab
                          </a>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
