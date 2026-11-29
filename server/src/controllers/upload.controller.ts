import { currentUser } from "../middleware/auth.js";
import { uploadFile } from "../services/upload.service.js";
import { asyncHandler, badRequest, sendSuccess } from "../utils/http.js";

export const uploadController = asyncHandler(async (req, res) => {
  currentUser(req);
  const file = req.file;
  if (!file) throw badRequest("Attach a file to upload.");
  const result = await uploadFile(file);
  sendSuccess(res, result, 201);
});
