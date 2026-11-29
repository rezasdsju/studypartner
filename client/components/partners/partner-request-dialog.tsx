"use client";

import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { apiSend, errorMessage } from "@/lib/api";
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import type { ScholarListItem } from "@/types";

const requestSchema = z.object({
  message: z.string().trim().max(600, "Keep your note under 600 characters."),
});

type RequestValues = z.infer<typeof requestSchema>;

export function PartnerRequestDialog({
  scholar,
  open,
  onOpenChange,
}: {
  scholar: ScholarListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const form = useForm<RequestValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: { message: "" },
  });

  useEffect(() => {
    if (!open) form.reset({ message: "" });
  }, [open, form]);

  const mutation = useMutation({
    mutationFn: (values: RequestValues) =>
      apiSend("/api/partner-requests", "POST", {
        toUserId: scholar?.id,
        message: values.message,
      }),
    onSuccess: () => {
      toast.success("Partner request sent", {
        description: `${scholar?.name ?? "This scholar"} will see your note in their requests.`,
      });
      void queryClient.invalidateQueries({ queryKey: ["scholars"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["partner-requests"] });
      onOpenChange(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Study with {scholar?.name ?? "this scholar"}?</DialogTitle>
          <DialogDescription>
            Introduce yourself and mention what you&apos;d like to work on. A specific note gets a
            much better response than a blank request.
          </DialogDescription>
        </DialogHeader>

        {scholar && (
          <div className="flex items-center gap-3 rounded-xl border bg-muted/25 p-3">
            <Avatar className="size-10">
              {scholar.image && <AvatarImage src={scholar.image} alt={scholar.name} />}
              <AvatarFallback>{initials(scholar.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{scholar.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {[scholar.profile?.educationLevel, scholar.profile?.institution]
                  .filter(Boolean)
                  .join(" · ") || "Scholar"}
              </p>
            </div>
            {scholar.matchReasons && scholar.matchReasons.length > 0 && (
              <span className="ml-auto hidden items-center gap-1 text-xs text-primary sm:flex">
                <Sparkles className="size-3.5" /> {scholar.matchReasons[0]}
              </span>
            )}
          </div>
        )}

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your note (optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Hi! I'm also working through Calculus II and free on Tuesday evenings. Want to compare notes?"
                      rows={4}
                      maxLength={600}
                      {...field}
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
              <Button type="submit" disabled={mutation.isPending || !scholar}>
                {mutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
                Send request
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
