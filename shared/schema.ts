import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const patchRequests = pgTable("patch_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  serviceName: text("service_name").notNull(),
  username: text("username").notNull(),
  password: text("password").notNull(), // Will be base64 encoded
  dockerfilePath: text("dockerfile_path").notNull(),
  bobNumber: text("bob_number").notNull(),
  status: text("status").notNull().default("in_progress"), // in_progress, completed, failed
  gitlabPipelineId: text("gitlab_pipeline_id"),
  baseImageVersion: text("base_image_version").default("NA"), // Base image version from artifacts
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const insertPatchRequestSchema = createInsertSchema(patchRequests).pick({
  serviceName: true,
  username: true,
  password: true,
  dockerfilePath: true,
  bobNumber: true,
});

export const triggerPatchSchema = insertPatchRequestSchema.extend({
  serviceName: z.string().min(1, "Service name is required"),
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
  dockerfilePath: z.string().min(1, "Dockerfile path is required"),
  bobNumber: z.string().min(1, "BOB number is required"),
});

export type InsertPatchRequest = z.infer<typeof insertPatchRequestSchema>;
export type PatchRequest = typeof patchRequests.$inferSelect;
export type TriggerPatchRequest = z.infer<typeof triggerPatchSchema>;

// GitLab API response types
export interface GitLabPipelineResponse {
  id: number;
  status: string;
  ref: string;
  web_url: string;
}

export interface PatchRequestStatus {
  id: string;
  status: string;
  gitlabPipelineId?: string;
  gitlabStatus?: string;
  webUrl?: string;
}

// Pipeline Artifacts schema
export const pipelineArtifacts = pgTable("pipeline_artifacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  pipelineId: text("pipeline_id").notNull(),
  artifactData: text("artifact_data").notNull(), // JSON string containing artifact information
  fetchedAt: timestamp("fetched_at").notNull().defaultNow(),
});

export type PipelineArtifact = typeof pipelineArtifacts.$inferSelect;
export type InsertPipelineArtifact = typeof pipelineArtifacts.$inferInsert;

// GitLab API artifact types
export interface GitLabJob {
  id: number;
  name: string;
  status: string;
  stage: string;
  web_url: string;
}

export interface GitLabArtifact {
  file_type: string;
  size: number;
  filename: string;
  file_format: string;
}

export interface ArtifactDownloadInfo {
  jobId: number;
  jobName: string;
  artifacts: GitLabArtifact[];
  downloadUrl: string;
}
