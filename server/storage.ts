import { type PatchRequest, type InsertPatchRequest } from "@shared/schema";
import { randomUUID } from "crypto";
import fs from "fs/promises";
import path from "path";

const DATA_FILE = path.join(process.cwd(), "patch-requests.json");

export interface IStorage {
  getPatchRequest(id: string): Promise<PatchRequest | undefined>;
  getAllPatchRequests(): Promise<PatchRequest[]>;
  createPatchRequest(request: InsertPatchRequest): Promise<PatchRequest>;
  updatePatchRequest(id: string, updates: Partial<PatchRequest>): Promise<PatchRequest | undefined>;
}

export class FileStorage implements IStorage {
  private async readData(): Promise<PatchRequest[]> {
    try {
      const data = await fs.readFile(DATA_FILE, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      // File doesn't exist or is invalid, return empty array
      return [];
    }
  }

  private async writeData(data: PatchRequest[]): Promise<void> {
    await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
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
}

export const storage = new FileStorage();
