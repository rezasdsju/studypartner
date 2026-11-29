import { createHash } from "node:crypto";
import { env } from "../config/env.js";
import { ApiError } from "../utils/http.js";

export interface UploadResult {
  url: string;
  provider: string;
  publicId?: string;
  bytes: number;
  mimeType: string;
}

export async function uploadFile(file: Express.Multer.File): Promise<UploadResult> {
  if (!env.cloudinaryEnabled) {
    throw new ApiError(
      503,
      "File storage is not configured on this server. Paste an external file URL instead, or ask the administrator to configure Cloudinary.",
      "STORAGE_NOT_CONFIGURED",
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = env.CLOUDINARY_FOLDER;
  const signature = createHash("sha1")
    .update(`folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`)
    .digest("hex");

  const form = new FormData();
  form.append(
    "file",
    new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }),
    file.originalname,
  );
  form.append("api_key", env.CLOUDINARY_API_KEY as string);
  form.append("timestamp", String(timestamp));
  form.append("folder", folder);
  form.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/auto/upload`,
    { method: "POST", body: form },
  );

  if (!response.ok) {
    const text = await response.text();
    console.error("Cloudinary upload failed:", response.status, text);
    throw new ApiError(502, "The file could not be uploaded to storage. Please try again.", "UPLOAD_FAILED");
  }

  const payload = (await response.json()) as {
    secure_url?: string;
    public_id?: string;
    bytes?: number;
  };
  if (!payload.secure_url) {
    throw new ApiError(502, "The storage provider returned an unexpected response.", "UPLOAD_FAILED");
  }

  return {
    url: payload.secure_url,
    provider: "cloudinary",
    publicId: payload.public_id,
    bytes: payload.bytes ?? file.size,
    mimeType: file.mimetype,
  };
}
