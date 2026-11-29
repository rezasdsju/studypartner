import type { RequestHandler } from "express";
import { ZodError, type ZodType } from "zod";
import { ApiError, zodDetails } from "../utils/http.js";

interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

/**
 * Validates and replaces body/query/params with parsed values.
 * Express 5 exposes req.query as a getter, so parsed values are stored on
 * req.valid and read through getValid<T>().
 */
export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req, _res, next) => {
    try {
      const valid: NonNullable<typeof req.valid> = {};
      if (schemas.params) valid.params = schemas.params.parse(req.params);
      if (schemas.query) valid.query = schemas.query.parse(req.query);
      if (schemas.body) valid.body = schemas.body.parse(req.body ?? {});
      req.valid = valid;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(
          new ApiError(422, "Some fields are invalid. Please review and try again.", "VALIDATION_ERROR", zodDetails(error)),
        );
        return;
      }
      next(error);
    }
  };
}
