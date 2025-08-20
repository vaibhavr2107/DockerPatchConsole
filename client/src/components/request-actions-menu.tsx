import { useState } from "react";
import { MoreVertical, Edit, Trash2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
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
          <DropdownMenuItem 
            onClick={() => setDeleteOpen(true)}
            className="cursor-pointer text-red-600 focus:text-red-600"
          >
            <Trash2 className="h-3 w-3 mr-2" />
            Delete
          </DropdownMenuItem>
          {request.gitlabPipelineId && (
            <DropdownMenuItem asChild>
              <a
                href={`https://gitlab.com/your-project/-/pipelines/${request.gitlabPipelineId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="cursor-pointer"
              >
                <ExternalLink className="h-3 w-3 mr-2" />
                GitLab
              </a>
            </DropdownMenuItem>
          )}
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