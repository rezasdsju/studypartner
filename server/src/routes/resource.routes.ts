import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  createResourceController,
  deleteResourceController,
  getResourceController,
  listResourcesController,
} from "../controllers/resource.controller.js";
import {
  createResourceSchema,
  listResourcesQuerySchema,
  resourceIdParamSchema,
} from "../validations/resource.js";

const router = Router();
router.use(requireAuth);

router.get("/", validate({ query: listResourcesQuerySchema }), listResourcesController);
router.post("/", validate({ body: createResourceSchema }), createResourceController);
router.get("/:id", validate({ params: resourceIdParamSchema }), getResourceController);
router.delete("/:id", validate({ params: resourceIdParamSchema }), deleteResourceController);

export default router;
