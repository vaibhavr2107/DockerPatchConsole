import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Rocket, Eye, EyeOff } from "lucide-react";
import { triggerPatchSchema, type TriggerPatchRequest } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function PatchRequestForm() {
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<TriggerPatchRequest>({
    resolver: zodResolver(triggerPatchSchema),
    defaultValues: {
      serviceName: "",
      username: "",
      password: "",
      dockerfilePath: "",
      bobNumber: "",
    },
  });

  const triggerPatchMutation = useMutation({
    mutationFn: async (data: TriggerPatchRequest) => {
      const response = await apiRequest("POST", "/api/gitlab/docker-patch", data);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Pipeline Triggered Successfully",
        description: `Patch request ${data.id} has been created and GitLab pipeline is starting.`,
      });
      
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/gitlab/docker-patch"] });
    },
    onError: (error) => {
      toast({
        title: "Error Triggering Pipeline",
        description: error instanceof Error ? error.message : "Failed to trigger pipeline",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: TriggerPatchRequest) => {
    triggerPatchMutation.mutate(data);
  };

  return (
    <Card className="mb-8">
      <CardHeader className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center">
          <Plus className="h-5 w-5 text-blue-600 mr-2" />
          <div>
            <h2 className="text-lg font-medium text-gray-900">Create New Patch Request</h2>
            <p className="text-sm text-gray-500 mt-1">Fill in the details to trigger a GitLab pipeline for Docker patching</p>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="serviceName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">
                      Service Name <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., user-service" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="bobNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">
                      OpenShift BOB Number <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., 21123" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">
                      Username <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="OpenShift username" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">
                      Password <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="OpenShift password"
                          {...field}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4 text-gray-400" />
                          ) : (
                            <Eye className="h-4 w-4 text-gray-400" />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="dockerfilePath"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-semibold">
                    Dockerfile Path <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., /src/services/user-service/Dockerfile" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end pt-4">
              <Button 
                type="submit" 
                disabled={triggerPatchMutation.isPending}
                className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700"
              >
                <Rocket className="h-4 w-4 mr-2" />
                {triggerPatchMutation.isPending ? "Triggering..." : "Trigger Pipeline"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
