import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Please share your name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  subject: z.string().trim().min(3, "Add a short subject.").max(160),
  message: z.string().trim().min(10, "Tell us a little more.").max(3000),
});

export type ContactInput = z.infer<typeof contactSchema>;
