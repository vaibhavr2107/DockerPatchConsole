import { type PatchRequest, type InsertPatchRequest, type PipelineArtifact, type InsertPipelineArtifact } from "@shared/schema";
import { randomUUID } from "crypto";
import fs from "fs/promises";
import config from "./config";

export interface IStorage {
  getPatchRequest(id: string): Promise<PatchRequest | undefined>;
  getAllPatchRequests(): Promise<PatchRequest[]>;
  createPatchRequest(request: InsertPatchRequest): Promise<PatchRequest>;
  updatePatchRequest(id: string, updates: Partial<PatchRequest>): Promise<PatchRequest | undefined>;
  updateBaseImageVersion(id: string, version: string): Promise<PatchRequest | undefined>;
  deletePatchRequest(id: string): Promise<boolean>;
  
  // Artifact storage methods
  createArtifact(artifact: InsertPipelineArtifact): Promise<PipelineArtifact>;
  getArtifactByPipelineId(pipelineId: string): Promise<PipelineArtifact | undefined>;
  getAllArtifacts(): Promise<PipelineArtifact[]>;
}

export class FileStorage implements IStorage {
  private async readData(): Promise<PatchRequest[]> {
    try {
      const data = await fs.readFile(config.storage.dataFile, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      // File doesn't exist or is invalid, return empty array
      return [];
    }
  }

  private async writeData(data: PatchRequest[]): Promise<void> {
    await fs.writeFile(config.storage.dataFile, JSON.stringify(data, null, 2), 'utf-8');
  }

  private async readArtifacts(): Promise<PipelineArtifact[]> {
    try {
      const data = await fs.readFile(config.storage.artifactsFile, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      // File doesn't exist or is invalid, return empty array
      return [];
    }
  }

  private async writeArtifacts(data: PipelineArtifact[]): Promise<void> {
    await fs.writeFile(config.storage.artifactsFile, JSON.stringify(data, null, 2), 'utf-8');
  }

  async getPatchRequest(id: string): Promise<PatchRequest | undefined> {
    const data = await this.readData();
    return data.find(request => request.id === id);
  }

  async getAllPatchRequests(): Promise<PatchRequest[]> {
    return await this.readData();
  }

  async createPatchRequest(insertRequest: InsertPatchRequest): Promise<PatchRequest> {
    const data = await this.readData();
    const id = randomUUID();
    const timestamp = new Date();
    
    const request: PatchRequest = {
      ...insertRequest,
      id,
      status: "in_progress",
      gitlabPipelineId: null,
      baseImageVersion: null,
      timestamp,
    };

    data.push(request);
    await this.writeData(data);
    return request;
  }

  async updatePatchRequest(id: string, updates: Partial<PatchRequest>): Promise<PatchRequest | undefined> {
    const data = await this.readData();
    const index = data.findIndex(request => request.id === id);
    
    if (index === -1) {
      return undefined;
    }

    data[index] = { ...data[index], ...updates };
    await this.writeData(data);
    return data[index];
  }

  // Artifact methods
  async createArtifact(insertArtifact: InsertPipelineArtifact): Promise<PipelineArtifact> {
    const data = await this.readArtifacts();
    const id = randomUUID();
    const fetchedAt = new Date();
    
    const artifact: PipelineArtifact = {
      ...insertArtifact,
      id,
      fetchedAt,
    };

    data.push(artifact);
    await this.writeArtifacts(data);
    return artifact;
  }

  async getArtifactByPipelineId(pipelineId: string): Promise<PipelineArtifact | undefined> {
    const data = await this.readArtifacts();
    return data.find(artifact => artifact.pipelineId === pipelineId);
  }

  async getAllArtifacts(): Promise<PipelineArtifact[]> {
    return await this.readArtifacts();
  }

  async updateBaseImageVersion(id: string, version: string): Promise<PatchRequest | undefined> {
    return await this.updatePatchRequest(id, { baseImageVersion: version });
  }

  async deletePatchRequest(id: string): Promise<boolean> {
    const data = await this.readData();
    const index = data.findIndex(request => request.id === id);
    
    if (index === -1) {
      return false;
    }

    data.splice(index, 1);
    await this.writeData(data);
    return true;
  }
}

export const storage = new FileStorage();
