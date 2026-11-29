"use client";

import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { apiSend, errorMessage } from "@/lib/api";
import { SUBJECTS } from "@/lib/constants";
import { ImageUploader } from "@/components/shared/image-uploader";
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
import type { Group } from "@/types";

const groupSchema = z.object({
  name: z.string().trim().min(3, "Group name must be at least 3 characters.").max(80),
  description: z
    .string()
    .trim()
    .min(10, "Describe the group in at least 10 characters.")
    .max(2000),
  subject: z.enum(SUBJECTS),
  maxMembers: z
    .number({ message: "Enter a member limit." })
    .int()
    .min(2, "A group needs at least 2 members.")
    .max(100, "Keep groups at 100 members or fewer."),
  visibility: z.enum(["public", "private"]),
  coverImage: z.union([z.literal(""), z.string().url("Use a valid image URL.")]),
});

type GroupValues = z.infer<typeof groupSchema>;

export function GroupFormDialog({
  open,
  onOpenChange,
  group,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group?: Group | null;
  onSaved?: (group: Group) => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(group);

  const form = useForm<GroupValues>({
    resolver: zodResolver(groupSchema),
    defaultValues: {
      name: "",
      description: "",
      subject: SUBJECTS[0],
      maxMembers: 8,
      visibility: "public",
      coverImage: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      name: group?.name ?? "",
      description: group?.description ?? "",
      subject: (group?.subject as GroupValues["subject"]) ?? SUBJECTS[0],
      maxMembers: group?.maxMembers ?? 8,
      visibility: group?.visibility ?? "public",
      coverImage: group?.coverImage ?? "",
    });
  }, [open, group, form]);

  const mutation = useMutation({
    mutationFn: (values: GroupValues) =>
      isEdit
        ? apiSend<Group>(`/api/study-groups/${group?.id}`, "PATCH", values)
        : apiSend<Group>("/api/study-groups", "POST", values),
    onSuccess: (saved) => {
      toast.success(isEdit ? "Group updated" : "Study group created", {
        description: isEdit
          ? "Your changes are live for all members."
          : "You are the manager. Invite members from the group workspace.",
      });
      void queryClient.invalidateQueries({ queryKey: ["groups"] });
      void queryClient.invalidateQueries({ queryKey: ["group", saved.id] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      onOpenChange(false);
      onSaved?.(saved);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit study group" : "Create a study group"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the details members see. The member limit cannot be lower than the current member count."
              : "Give the group a clear subject and a limit that keeps conversation useful."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Group name</FormLabel>
                  <FormControl>
                    <Input placeholder="Calculus II — problem set crew" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="What will you work on, how often will you meet, and who is this for?"
                      rows={4}
                      maxLength={2000}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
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
                name="maxMembers"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Member limit</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={2}
                        max={100}
                        value={field.value}
                        onChange={(event) => field.onChange(Number(event.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="visibility"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Visibility</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="public">Public — anyone can join</SelectItem>
                      <SelectItem value="private">Private — review every request</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Private groups still appear in discovery, but new members need your approval.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="coverImage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cover image (optional)</FormLabel>
                  <FormControl>
                    <ImageUploader
                      value={field.value}
                      onChange={field.onChange}
                      name={form.watch("name") || "Group"}
                      description="A cover helps the group stand out. Upload an image or paste a URL."
                      size="size-14 rounded-xl"
                    />
                  </FormControl>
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
                  <Save className="size-4" />
                )}
                {isEdit ? "Save changes" : "Create group"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
