import { Request, Response } from "express";
import { z } from "zod";
import { triggerPatchSchema } from "@shared/schema";
import { patchRequestService } from "../services/patchRequestService";

const ADMIN_CODE = "9876";

const adminAuthSchema = z.object({
  adminCode: z.string().min(1, "Admin code is required"),
});

const editPatchRequestSchema = triggerPatchSchema.extend({
  adminCode: z.string().min(1, "Admin code is required"),
});

export class AdminController {
  private validateAdminCode(code: string): boolean {
    return code === ADMIN_CODE;
  }

  async editPatchRequest(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const validatedData = editPatchRequestSchema.parse(req.body);
      
      // Validate admin code
      if (!this.validateAdminCode(validatedData.adminCode)) {
        res.status(403).json({
          success: false,
          error: "Invalid admin code",
        });
        return;
      }

      // Get existing request
      const existingRequest = await patchRequestService.getPatchRequestById(id);
      if (!existingRequest) {
        res.status(404).json({
          success: false,
          error: "Patch request not found",
        });
        return;
      }

      // Update the request with new data (excluding adminCode)
      const { adminCode, ...updateData } = validatedData;
      const updatedRequest = await patchRequestService.updatePatchRequest(id, {
        serviceName: updateData.serviceName,
        username: updateData.username,
        password: Buffer.from(updateData.password).toString('base64'),
        dockerfilePath: updateData.dockerfilePath,
        bobNumber: updateData.bobNumber,
      });

      res.json({
        success: true,
        message: "Patch request updated successfully",
        request: updatedRequest,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          error: "Validation failed",
          details: error.errors,
        });
      } else {
        console.error("Error editing patch request:", error);
        res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : "Failed to edit patch request",
        });
      }
    }
  }

  async deletePatchRequest(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const validatedData = adminAuthSchema.parse(req.body);
      
      // Validate admin code
      if (!this.validateAdminCode(validatedData.adminCode)) {
        res.status(403).json({
          success: false,
          error: "Invalid admin code",
        });
        return;
      }

      // Check if request exists
      const existingRequest = await patchRequestService.getPatchRequestById(id);
      if (!existingRequest) {
        res.status(404).json({
          success: false,
          error: "Patch request not found",
        });
        return;
      }

      // Delete the request
      const success = await patchRequestService.deletePatchRequest(id);
      
      if (success) {
        res.json({
          success: true,
          message: "Patch request deleted successfully",
        });
      } else {
        res.status(500).json({
          success: false,
          error: "Failed to delete patch request",
        });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          error: "Validation failed",
          details: error.errors,
        });
      } else {
        console.error("Error deleting patch request:", error);
        res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : "Failed to delete patch request",
        });
      }
    }
  }
}

export const adminController = new AdminController();