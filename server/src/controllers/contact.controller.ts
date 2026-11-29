import { collections } from "../config/db.js";
import { asyncHandler, getValid, sendSuccess } from "../utils/http.js";
import type { ContactInput } from "../validations/contact.js";

export const contactController = asyncHandler(async (req, res) => {
  const body = getValid<ContactInput>(req, "body");
  const now = new Date();

  await collections.contactMessages.insertOne({
    name: body.name,
    email: body.email,
    subject: body.subject,
    message: body.message,
    read: false,
    createdAt: now,
  });

  const admins = await collections.users
    .find({ role: "admin", status: "active" }, { projection: { _id: 1 } })
    .toArray();
  if (admins.length > 0) {
    await collections.notifications.insertMany(
      admins.map((admin) => ({
        userId: admin._id,
        type: "report_received" as const,
        title: "New contact message",
        message: `${body.name} (${body.email}): ${body.subject}`,
        link: "/dashboard/admin/settings",
        read: false,
        createdAt: now,
      })),
    );
  }

  sendSuccess(res, { received: true }, 201);
});
