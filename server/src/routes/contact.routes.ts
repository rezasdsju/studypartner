import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { contactController } from "../controllers/contact.controller.js";
import { contactSchema } from "../validations/contact.js";

const router = Router();
router.post("/", validate({ body: contactSchema }), contactController);

export default router;
