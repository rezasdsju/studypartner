import type { ErrorRequestHandler, RequestHandler } from "express";
import { MongoServerError } from "mongodb";
import { MulterError } from "multer";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { ApiError, zodDetails } from "../utils/http.js";

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: `Route ${req.method} ${req.originalUrl} does not exist.`,
    },
  });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (res.headersSent) return;

  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      success: false,
      error: {
        code: error.code,
        message: error.message,
        ...(error.details !== undefined ? { details: error.details } : {}),
      },
    });
    return;
  }

  if (error instanceof ZodError) {
    res.status(422).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Some fields are invalid.",
        details: zodDetails(error),
      },
    });
    return;
  }

  if (error instanceof MongoServerError && error.code === 11000) {
    res.status(409).json({
      success: false,
      error: {
        code: "DUPLICATE",
        message: "That record already exists.",
      },
    });
    return;
  }

  if (error instanceof MulterError) {
    res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
      success: false,
      error: {
        code: error.code === "LIMIT_FILE_SIZE" ? "PAYLOAD_TOO_LARGE" : "UPLOAD_ERROR",
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "That file is too large. The maximum size is 10 MB."
            : "The upload could not be processed.",
      },
    });
    return;
  }

  // Body-parser errors
  if (typeof error === "object" && error !== null && "type" in error) {
    const typed = error as { type?: string; status?: number };
    if (typed.type === "entity.parse.failed") {
      res.status(400).json({
        success: false,
        error: { code: "BAD_JSON", message: "The request body is not valid JSON." },
      });
      return;
    }
    if (typed.type === "entity.too.large") {
      res.status(413).json({
        success: false,
        error: { code: "PAYLOAD_TOO_LARGE", message: "The request body is too large." },
      });
      return;
    }
  }

  console.error("Unhandled API error:", error);
  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "Something went wrong on our side. Please try again.",
      ...(env.isProd ? {} : { details: error instanceof Error ? error.message : String(error) }),
    },
  });
};
