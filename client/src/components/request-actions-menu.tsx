import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MoreVertical, Edit, Trash2, ExternalLink, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import AdminActions from "@/components/admin-actions";

interface PatchRequest {
  id: string;
  serviceName: string;
  username: string;
  bobNumber: string;
  dockerfilePath: string;
  status: string;
  gitlabPipelineId?: string;
  baseImageVersion?: string;
  timestamp: string;
}

interface RequestActionsMenuProps {
  request: PatchRequest;
}

export default function RequestActionsMenu({ request }: RequestActionsMenuProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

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

  const handleFetchArtifacts = () => {
    fetchArtifactsMutation.mutate(request.id);
  };

  return (
    <div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="inline-flex items-center text-xs bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
          >
            <MoreVertical className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem 
            onClick={() => setEditOpen(true)}
            className="cursor-pointer"
          >
            <Edit className="h-3 w-3 mr-2" />
            Edit
          </DropdownMenuItem>
          {request.gitlabPipelineId && (
            <DropdownMenuItem asChild>
              <a
                href={`https://gitlab.com/vaibhavrblog2-group/vaibhavrblog2-project/-/pipelines/${request.gitlabPipelineId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="cursor-pointer"
              >
                <ExternalLink className="h-3 w-3 mr-2" />
                GitLab
              </a>
            </DropdownMenuItem>
          )}
          {request.status === "completed" && request.gitlabPipelineId && (
            <DropdownMenuItem 
              onClick={handleFetchArtifacts}
              className="cursor-pointer"
              disabled={fetchArtifactsMutation.isPending}
            >
              <Archive className="h-3 w-3 mr-2" />
              {fetchArtifactsMutation.isPending ? "Fetching..." : "Artifacts"}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem 
            onClick={() => setDeleteOpen(true)}
            className="cursor-pointer text-red-600 focus:text-red-600"
          >
            <Trash2 className="h-3 w-3 mr-2" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      
      <AdminActions 
        request={request} 
        editOpen={editOpen} 
        setEditOpen={setEditOpen}
        deleteOpen={deleteOpen} 
        setDeleteOpen={setDeleteOpen}
      />
    </div>
  );
}