import { Router } from "express";
import { patchRequestController } from "../controllers/patchRequestController";

export const patchRequestRoutes = Router();

// POST /api/gitlab/docker-patch - Create new patch request and trigger pipeline
patchRequestRoutes.post("/", patchRequestController.createPatchRequest.bind(patchRequestController));

// GET /api/gitlab/docker-patch - Get all patch requests
patchRequestRoutes.get("/", patchRequestController.getAllPatchRequests.bind(patchRequestController));

// GET /api/gitlab/docker-patch/:id/status - Check patch request status
patchRequestRoutes.get("/:id/status", patchRequestController.getPatchRequestStatus.bind(patchRequestController));

// POST /api/gitlab/docker-patch/:id/retrigger - Retrigger pipeline for specific request
patchRequestRoutes.post("/:id/retrigger", patchRequestController.retriggerPatchRequest.bind(patchRequestController));

// POST /api/gitlab/docker-patch/trigger-all - Trigger all pipelines
patchRequestRoutes.post("/trigger-all", patchRequestController.triggerAllPipelines.bind(patchRequestController));

// POST /api/gitlab/docker-patch/:id/fetch-artifacts - Fetch artifacts for specific request
patchRequestRoutes.post("/:id/fetch-artifacts", patchRequestController.fetchArtifacts.bind(patchRequestController));