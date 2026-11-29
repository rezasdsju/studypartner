import type { z } from "zod";
import { currentUser } from "../middleware/auth.js";
import { createReport, listMyReports, listReports, updateReport } from "../services/report.service.js";
import { asyncHandler, getValid, sendPaginated, sendSuccess } from "../utils/http.js";
import type {
  createReportSchema,
  listReportsQuerySchema,
  reportIdParamSchema,
  updateReportSchema,
} from "../validations/report.js";

type CreateBody = z.infer<typeof createReportSchema>;
type ListQuery = z.infer<typeof listReportsQuerySchema>;
type ReportParams = z.infer<typeof reportIdParamSchema>;
type UpdateBody = z.infer<typeof updateReportSchema>;

export const createReportController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const body = getValid<CreateBody>(req, "body");
  const report = await createReport(user, body);
  sendSuccess(res, report, 201);
});

export const listMyReportsController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const query = getValid<ListQuery>(req, "query");
  const { items, total } = await listMyReports(user, query.page, query.limit);
  sendPaginated(res, items, query.page, query.limit, total);
});

export const listReportsController = asyncHandler(async (req, res) => {
  const query = getValid<ListQuery>(req, "query");
  const { items, total } = await listReports({
    page: query.page,
    limit: query.limit,
    status: query.status,
    targetType: query.targetType,
  });
  sendPaginated(res, items, query.page, query.limit, total);
});

export const updateReportController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const { id } = getValid<ReportParams>(req, "params");
  const body = getValid<UpdateBody>(req, "body");
  const report = await updateReport(user, id, body);
  sendSuccess(res, report);
});
