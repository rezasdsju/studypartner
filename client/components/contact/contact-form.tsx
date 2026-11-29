"use client";

import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Loader2, Mail, MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";
import { apiSend, errorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please share your name."),
  email: z.string().trim().email("Enter a valid email address."),
  subject: z.string().trim().min(3, "Add a short subject."),
  message: z.string().trim().min(10, "Tell us a little more."),
});

type ContactValues = z.infer<typeof contactSchema>;

export function ContactForm() {
  const form = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", subject: "", message: "" },
  });

  const mutation = useMutation({
    mutationFn: (values: ContactValues) => apiSend("/api/contact", "POST", values),
    onSuccess: () => {
      toast.success("Message sent", {
        description: "Thanks for reaching out. The team will get back to you soon.",
      });
      form.reset();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  if (mutation.isSuccess) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
          <div className="grid size-12 place-items-center rounded-2xl bg-success/15 text-success">
            <CheckCircle2 className="size-6" />
          </div>
          <h2 className="text-lg font-semibold">Message received</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            We&apos;ve passed your note to the platform team. If your message needs a reply,
            you&apos;ll hear from us at the email you provided.
          </p>
          <Button variant="outline" className="mt-2" onClick={() => mutation.reset()}>
            Send another message
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6 sm:p-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Your name</FormLabel>
                    <FormControl>
                      <Input placeholder="Ada Lovelace" autoComplete="name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="you@university.edu"
                        autoComplete="email"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <FormControl>
                    <Input placeholder="How can we help?" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Message</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Share the details…" rows={6} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full sm:w-auto" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
              Send message
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export function ContactInfo() {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-xl border bg-card p-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Mail className="size-4" />
        </span>
        <div>
          <p className="text-sm font-medium">Email the team</p>
          <p className="mt-0.5 text-sm text-muted-foreground">hello@studypartner.app</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Moderation and account issues are usually answered within two working days.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3 rounded-xl border bg-card p-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
          <MessageSquare className="size-4" />
        </span>
        <div>
          <p className="text-sm font-medium">Report something in-app</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Use the report button on any profile, group, session, or resource.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Reports go directly to the moderation dashboard and stay private.
          </p>
        </div>
      </div>
    </div>
  );
}
