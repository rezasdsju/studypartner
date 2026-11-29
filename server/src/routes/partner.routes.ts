import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  acceptRequestController,
  cancelRequestController,
  listPartnersController,
  receivedRequestsController,
  rejectRequestController,
  removePartnerController,
  sendRequestController,
  sentRequestsController,
} from "../controllers/partner.controller.js";
import {
  createPartnerRequestSchema,
  partnerIdParamSchema,
  partnerListQuerySchema,
} from "../validations/partner.js";

export const partnerRequestRouter = Router();
partnerRequestRouter.use(requireAuth);

partnerRequestRouter.post(
  "/",
  validate({ body: createPartnerRequestSchema }),
  sendRequestController,
);
partnerRequestRouter.get(
  "/received",
  validate({ query: partnerListQuerySchema }),
  receivedRequestsController,
);
partnerRequestRouter.get(
  "/sent",
  validate({ query: partnerListQuerySchema }),
  sentRequestsController,
);
partnerRequestRouter.patch(
  "/:id/accept",
  validate({ params: partnerIdParamSchema }),
  acceptRequestController,
);
partnerRequestRouter.patch(
  "/:id/reject",
  validate({ params: partnerIdParamSchema }),
  rejectRequestController,
);
partnerRequestRouter.delete(
  "/:id",
  validate({ params: partnerIdParamSchema }),
  cancelRequestController,
);

export const partnerRouter = Router();
partnerRouter.use(requireAuth);
partnerRouter.get("/", validate({ query: partnerListQuerySchema }), listPartnersController);
partnerRouter.delete("/:id", validate({ params: partnerIdParamSchema }), removePartnerController);
