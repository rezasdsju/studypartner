import { Router } from "express";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  getMeController,
  getScholarController,
  listScholarsController,
  suggestionsController,
  updateMeController,
} from "../controllers/scholar.controller.js";
import {
  listScholarsQuerySchema,
  scholarIdParamSchema,
  suggestionsQuerySchema,
  updateProfileSchema,
} from "../validations/scholar.js";

const router = Router();

router.get("/me", requireAuth, getMeController);
router.patch("/me", requireAuth, validate({ body: updateProfileSchema }), updateMeController);
router.get(
  "/suggestions",
  requireAuth,
  validate({ query: suggestionsQuerySchema }),
  suggestionsController,
);
router.get(
  "/",
  optionalAuth,
  validate({ query: listScholarsQuerySchema }),
  listScholarsController,
);
router.get(
  "/:id",
  optionalAuth,
  validate({ params: scholarIdParamSchema }),
  getScholarController,
);

export default router;
