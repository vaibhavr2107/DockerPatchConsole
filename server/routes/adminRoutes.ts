import { Router } from "express";
import { adminController } from "../controllers/adminController";

export const adminRoutes = Router();

// PUT /api/admin/patch-requests/:id - Edit patch request (requires admin code)
adminRoutes.put("/patch-requests/:id", adminController.editPatchRequest.bind(adminController));

// DELETE /api/admin/patch-requests/:id - Delete patch request (requires admin code)
adminRoutes.delete("/patch-requests/:id", adminController.deletePatchRequest.bind(adminController));