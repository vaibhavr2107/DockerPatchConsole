import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { triggerPatchSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const editSchema = triggerPatchSchema.extend({
  adminCode: z.string().min(1, "Admin code is required"),
});

const deleteSchema = z.object({
  adminCode: z.string().min(1, "Admin code is required"),
});

interface PatchRequest {
  id: string;
  serviceName: string;
  username: string;
  dockerfilePath: string;
  bobNumber: string;
  status: string;
  gitlabPipelineId?: string;
  baseImageVersion?: string;
  timestamp: string;
}

interface AdminActionsProps {
  request: PatchRequest;
  editOpen: boolean;
  setEditOpen: (open: boolean) => void;
  deleteOpen: boolean;
  setDeleteOpen: (open: boolean) => void;
}

export default function AdminActions({ request, editOpen, setEditOpen, deleteOpen, setDeleteOpen }: AdminActionsProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const editForm = useForm<z.infer<typeof editSchema>>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      serviceName: request.serviceName,
      username: request.username,
      password: "",
      dockerfilePath: request.dockerfilePath,
      bobNumber: request.bobNumber,
      adminCode: "",
    },
  });

  const deleteForm = useForm<z.infer<typeof deleteSchema>>({
    resolver: zodResolver(deleteSchema),
    defaultValues: {
      adminCode: "",
    },
  });

  const editMutation = useMutation({
    mutationFn: async (data: z.infer<typeof editSchema>) => {
      const response = await apiRequest("PUT", `/api/admin/patch-requests/${request.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Request Updated",
        description: "Patch request has been successfully updated.",
      });
      setEditOpen(false);
      editForm.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/gitlab/docker-patch"] });
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update patch request",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (data: z.infer<typeof deleteSchema>) => {
      const response = await apiRequest("DELETE", `/api/admin/patch-requests/${request.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Request Deleted",
        description: "Patch request has been permanently deleted.",
      });
      setDeleteOpen(false);
      deleteForm.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/gitlab/docker-patch"] });
    },
    onError: (error: any) => {
      toast({
        title: "Delete Failed",
        description: error.message || "Failed to delete patch request",
        variant: "destructive",
      });
    },
  });

  const onEdit = (data: z.infer<typeof editSchema>) => {
    editMutation.mutate(data);
  };

  const onDelete = (data: z.infer<typeof deleteSchema>) => {
    deleteMutation.mutate(data);
  };

  return (
    <div>
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Patch Request</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEdit)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="serviceName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Service Name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" {...field} placeholder="Enter new password" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="dockerfilePath"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dockerfile Path</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="bobNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>BOB Number</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="adminCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Admin Code</FormLabel>
                    <FormControl>
                      <Input type="password" {...field} placeholder="Enter admin code" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditOpen(false)}
                  disabled={editMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={editMutation.isPending}>
                  {editMutation.isPending ? "Updating..." : "Update"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Delete Patch Request</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-gray-600 mb-4">
              Are you sure you want to delete this patch request? This action cannot be undone.
            </p>
            <div className="bg-gray-50 p-3 rounded text-sm">
              <strong>Service:</strong> {request.serviceName}<br />
              <strong>BOB Number:</strong> {request.bobNumber}<br />
              <strong>ID:</strong> {request.id.slice(0, 8)}...
            </div>
          </div>
          <Form {...deleteForm}>
            <form onSubmit={deleteForm.handleSubmit(onDelete)} className="space-y-4">
              <FormField
                control={deleteForm.control}
                name="adminCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Admin Code</FormLabel>
                    <FormControl>
                      <Input type="password" {...field} placeholder="Enter admin code to confirm" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeleteOpen(false)}
                  disabled={deleteMutation.isPending}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  variant="destructive" 
                  disabled={deleteMutation.isPending}
                >
                  {deleteMutation.isPending ? "Deleting..." : "Delete"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}