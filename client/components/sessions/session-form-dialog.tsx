"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CalendarPlus, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiList, apiSend, errorMessage } from "@/lib/api";
import { SUBJECTS } from "@/lib/constants";
import { todayIso } from "@/lib/format";
import { initials } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Group, PartnerUser, StudySession } from "@/types";

const NONE = "none";

const sessionSchema = z
  .object({
    title: z.string().trim().min(3, "Title must be at least 3 characters.").max(120),
    description: z.string().max(2000),
    subject: z.enum(SUBJECTS),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date."),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a start time."),
    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose an end time."),
    meetingType: z.enum(["online", "offline"]),
    location: z.string().max(240),
    meetingLink: z.union([z.literal(""), z.string().url("Enter a valid meeting URL.")]),
    groupId: z.string(),
    inviteeIds: z.array(z.string()),
  })
  .superRefine((values, ctx) => {
    if (values.endTime <= values.startTime) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "The end time must be after the start time.",
      });
    }
    if (values.meetingType === "online" && !values.meetingLink) {
      ctx.addIssue({
        code: "custom",
        path: ["meetingLink"],
        message: "Add a meeting link for online sessions.",
      });
    }
    if (values.meetingType === "offline" && !values.location.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["location"],
        message: "Add a location for in-person sessions.",
      });
    }
  });

type SessionValues = z.infer<typeof sessionSchema>;

export function SessionFormDialog({
  open,
  onOpenChange,
  session,
  defaultGroupId,
  defaultInviteeId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session?: StudySession | null;
  defaultGroupId?: string;
  defaultInviteeId?: string;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(session);

  const form = useForm<SessionValues>({
    resolver: zodResolver(sessionSchema),
    defaultValues: {
      title: "",
      description: "",
      subject: SUBJECTS[0],
      date: todayIso(),
      startTime: "18:00",
      endTime: "19:30",
      meetingType: "online",
      location: "",
      meetingLink: "",
      groupId: NONE,
      inviteeIds: [],
    },
  });

  const partners = useQuery({
    queryKey: ["partners", "for-session"],
    queryFn: () => apiList<PartnerUser>("/api/partners?limit=100"),
    enabled: open,
  });

  const groups = useQuery({
    queryKey: ["groups", "for-session"],
    queryFn: () => apiList<Group>("/api/study-groups?mine=true&limit=100"),
    enabled: open,
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      title: session?.title ?? "",
      description: session?.description ?? "",
      subject: (session?.subject as SessionValues["subject"]) ?? SUBJECTS[0],
      date: session?.date ?? todayIso(),
      startTime: session?.startTime ?? "18:00",
      endTime: session?.endTime ?? "19:30",
      meetingType: session?.meetingType ?? "online",
      location: session?.location ?? "",
      meetingLink: session?.meetingLink ?? "",
      groupId: session?.group?.id ?? defaultGroupId ?? NONE,
      inviteeIds: session
        ? session.invitations
            .map((invitation) => invitation.invitee?.id)
            .filter((id): id is string => Boolean(id))
        : defaultInviteeId
          ? [defaultInviteeId]
          : [],
    });
  }, [open, session, defaultGroupId, defaultInviteeId, form]);

  const mutation = useMutation({
    mutationFn: (values: SessionValues) => {
      const payload = {
        ...values,
        groupId: values.groupId === NONE ? "" : values.groupId,
      };
      return isEdit
        ? apiSend<StudySession>(`/api/study-sessions/${session?.id}`, "PATCH", payload)
        : apiSend<StudySession>("/api/study-sessions", "POST", payload);
    },
    onSuccess: (saved) => {
      toast.success(isEdit ? "Session updated" : "Session scheduled", {
        description: isEdit
          ? "Invitations and calendar details are up to date."
          : "Invited partners will see it in their sessions and notifications.",
      });
      void queryClient.invalidateQueries({ queryKey: ["sessions"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      if (saved.group?.id) {
        void queryClient.invalidateQueries({ queryKey: ["sessions", "group", saved.group.id] });
      }
      onOpenChange(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const meetingType = form.watch("meetingType");
  const selectedInvitees = form.watch("inviteeIds");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit study session" : "Schedule a study session"}</DialogTitle>
          <DialogDescription>
            Pick a real time and place. You can invite study partners, and attach the session to a
            group so every member can see it.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Session title</FormLabel>
                    <FormControl>
                      <Input placeholder="Linear algebra problem set sprint" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {SUBJECTS.map((subject) => (
                          <SelectItem key={subject} value={subject}>
                            {subject}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="groupId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Group (optional)</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Personal session" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={NONE}>Personal session</SelectItem>
                        {(groups.data?.items ?? []).map((group) => (
                          <SelectItem key={group.id} value={group.id}>
                            {group.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Group sessions are visible to every member.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl>
                      <Input type="date" min={todayIso()} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="startTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="endTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="meetingType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Format</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="online">Online</SelectItem>
                        <SelectItem value="offline">In person</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {meetingType === "online" ? (
                <FormField
                  control={form.control}
                  name="meetingLink"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Meeting link</FormLabel>
                      <FormControl>
                        <Input placeholder="https://meet.google.com/..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : (
                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location</FormLabel>
                      <FormControl>
                        <Input placeholder="Main library, room 204" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>What will you cover? (optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Bring the problem set; we'll work through questions 4–9 together."
                        rows={3}
                        maxLength={2000}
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
              name="inviteeIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Invite study partners</FormLabel>
                  <FormDescription>
                    Only your partners can be invited. Group members can already see group
                    sessions.
                  </FormDescription>
                  {partners.isLoading ? (
                    <p className="text-xs text-muted-foreground">Loading partners…</p>
                  ) : (partners.data?.items.length ?? 0) === 0 ? (
                    <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                      You don&apos;t have study partners yet. You can still schedule the session and
                      invite people later.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {(partners.data?.items ?? []).map((partner) => {
                        const selected = selectedInvitees.includes(partner.id);
                        return (
                          <button
                            key={partner.id}
                            type="button"
                            aria-pressed={selected}
                            onClick={() =>
                              field.onChange(
                                selected
                                  ? field.value.filter((id) => id !== partner.id)
                                  : [...field.value, partner.id],
                              )
                            }
                            className={cn(
                              "inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs font-medium transition-colors",
                              selected
                                ? "border-primary/30 bg-primary/10 text-primary"
                                : "bg-background text-muted-foreground hover:border-primary/30 hover:text-foreground",
                            )}
                          >
                            <Avatar className="size-6 text-[9px]">
                              {partner.image && (
                                <AvatarImage src={partner.image} alt={partner.name} />
                              )}
                              <AvatarFallback>{initials(partner.name)}</AvatarFallback>
                            </Avatar>
                            {partner.name}
                            {selected && <Check className="size-3" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <CalendarPlus className="size-4" />
                )}
                {isEdit ? "Save session" : "Schedule session"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
