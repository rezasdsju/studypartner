"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Save,
  Sparkles,
  UserCircle,
} from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiSend, errorMessage } from "@/lib/api";
import {
  AVAILABLE_DAYS,
  EDUCATION_LEVELS,
  PREFERRED_TIMES,
  STUDY_METHODS,
  SUBJECTS,
} from "@/lib/constants";
import { profileCompletion } from "@/lib/profile";
import { initials } from "@/lib/utils";
import { ImageUploader } from "@/components/shared/image-uploader";
import { MultiSelectChips } from "@/components/shared/multi-select-chips";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { ScholarProfile, User } from "@/types";

const NONE = "none";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Please use at least 2 characters.").max(80),
  image: z.union([z.literal(""), z.string().url("Use a valid image URL.")]),
  bio: z.string().max(1200, "Keep your bio under 1200 characters."),
  institution: z.string().max(160),
  educationLevel: z.union([z.enum(EDUCATION_LEVELS), z.literal("")]),
  department: z.string().max(160),
  subjects: z.array(z.enum(SUBJECTS)).max(12),
  studyMethods: z.array(z.enum(STUDY_METHODS)).max(8),
  availableDays: z.array(z.enum(AVAILABLE_DAYS)).max(7),
  preferredTime: z.union([z.enum(PREFERRED_TIMES), z.literal("")]),
  learningGoals: z.string().max(1000),
  location: z.string().max(160),
  visibility: z.enum(["public", "private"]),
});

type ProfileValues = z.infer<typeof profileSchema>;

interface MyProfileResponse {
  user: User;
  profile: ScholarProfile | null;
}

export function ProfileEditor({ welcome = false }: { welcome?: boolean }) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["scholars", "me"],
    queryFn: () => apiGet<MyProfileResponse>("/api/scholars/me"),
  });

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: "",
      image: "",
      bio: "",
      institution: "",
      educationLevel: "",
      department: "",
      subjects: [],
      studyMethods: [],
      availableDays: [],
      preferredTime: "",
      learningGoals: "",
      location: "",
      visibility: "public",
    },
  });

  useEffect(() => {
    if (!query.data) return;
    const { user, profile } = query.data;
    form.reset({
      name: user.name ?? "",
      image: user.image ?? "",
      bio: profile?.bio ?? "",
      institution: profile?.institution ?? "",
      educationLevel: (profile?.educationLevel as ProfileValues["educationLevel"]) ?? "",
      department: profile?.department ?? "",
      subjects: (profile?.subjects ?? []) as ProfileValues["subjects"],
      studyMethods: (profile?.studyMethods ?? []) as ProfileValues["studyMethods"],
      availableDays: (profile?.availableDays ?? []) as ProfileValues["availableDays"],
      preferredTime: (profile?.preferredTime as ProfileValues["preferredTime"]) ?? "",
      learningGoals: profile?.learningGoals ?? "",
      location: profile?.location ?? "",
      visibility: profile?.visibility ?? "public",
    });
  }, [query.data, form]);

  const save = useMutation({
    mutationFn: (values: ProfileValues) =>
      apiSend<MyProfileResponse>("/api/scholars/me", "PATCH", values),
    onSuccess: (data) => {
      toast.success("Profile saved", {
        description: "Your updates are live for anyone who can see your profile.",
      });
      queryClient.setQueryData(["scholars", "me"], data);
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["scholars"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const completion = profileCompletion(query.data?.profile);
  const watched = form.watch();

  if (query.isError) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="We couldn't load your profile"
        description={errorMessage(query.error)}
        action={
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        }
      />
    );
  }

  if (query.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Skeleton className="h-[32rem] rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Your identity"
        title="My profile"
        description="This is how other scholars see you. A complete profile leads to better partner suggestions and more useful requests."
        actions={
          <Button type="submit" form="profile-form" disabled={save.isPending}>
            {save.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Save changes
          </Button>
        }
      />

      {welcome && (
        <div className="flex items-start gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Sparkles className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold">Welcome to StudyPartner</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Add your subjects and availability first — those two fields power most of your
              matches. Everything else can wait.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Form {...form}>
          <form
            id="profile-form"
            onSubmit={form.handleSubmit((values) => save.mutate(values))}
            className="space-y-4"
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Public identity</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="image"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Profile photo</FormLabel>
                      <FormControl>
                        <ImageUploader
                          value={field.value}
                          onChange={field.onChange}
                          name={watched.name || "Scholar"}
                          description="A clear photo helps people recognise you. Leave blank to use your initials."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full name</FormLabel>
                        <FormControl>
                          <Input placeholder="Ada Lovelace" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="institution"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Institution</FormLabel>
                        <FormControl>
                          <Input placeholder="University of Lagos" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="department"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Department</FormLabel>
                        <FormControl>
                          <Input placeholder="Applied Mathematics" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="educationLevel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Education level</FormLabel>
                        <Select
                          value={field.value || NONE}
                          onValueChange={(value) =>
                            field.onChange(value === NONE ? "" : value)
                          }
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select level" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value={NONE}>Not specified</SelectItem>
                            {EDUCATION_LEVELS.map((level) => (
                              <SelectItem key={level} value={level}>
                                {level}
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
                    name="location"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Location</FormLabel>
                        <FormControl>
                          <Input placeholder="Lagos, Nigeria" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="bio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Short bio</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="What are you studying, and how do you like to work? Two or three sentences is plenty."
                          rows={4}
                          maxLength={1200}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Study preferences</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <FormField
                  control={form.control}
                  name="subjects"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subjects</FormLabel>
                      <FormControl>
                        <MultiSelectChips
                          options={SUBJECTS}
                          value={field.value}
                          onChange={field.onChange}
                          max={12}
                        />
                      </FormControl>
                      <FormDescription>Pick up to 12. These drive most matches.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="studyMethods"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>How you like to study</FormLabel>
                      <FormControl>
                        <MultiSelectChips
                          options={STUDY_METHODS}
                          value={field.value}
                          onChange={field.onChange}
                          max={8}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="availableDays"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Available days</FormLabel>
                        <FormControl>
                          <MultiSelectChips
                            options={AVAILABLE_DAYS}
                            value={field.value}
                            onChange={field.onChange}
                            max={7}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="preferredTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preferred time</FormLabel>
                        <Select
                          value={field.value || NONE}
                          onValueChange={(value) =>
                            field.onChange(value === NONE ? "" : value)
                          }
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a time" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value={NONE}>Not specified</SelectItem>
                            {PREFERRED_TIMES.map((time) => (
                              <SelectItem key={time} value={time}>
                                {time}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="learningGoals"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Learning goals</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="e.g. Finish the linear algebra problem sets before finals and get comfortable with proofs."
                          rows={3}
                          maxLength={1000}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Visibility</CardTitle>
              </CardHeader>
              <CardContent>
                <FormField
                  control={form.control}
                  name="visibility"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start justify-between gap-4 rounded-xl border p-4">
                      <div className="space-y-1">
                        <FormLabel className="flex items-center gap-1.5 text-sm">
                          {field.value === "public" ? (
                            <Eye className="size-4 text-primary" />
                          ) : (
                            <EyeOff className="size-4 text-muted-foreground" />
                          )}
                          {field.value === "public" ? "Public profile" : "Private profile"}
                        </FormLabel>
                        <FormDescription>
                          {field.value === "public"
                            ? "Your profile appears in the scholar directory and can be discovered by other scholars."
                            : "Your profile is hidden from discovery. Only you, admins, and existing partners can see it."}
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value === "public"}
                          onCheckedChange={(checked) =>
                            field.onChange(checked ? "public" : "private")
                          }
                          aria-label="Toggle public profile"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                Save changes
              </Button>
            </div>
          </form>
        </Form>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="size-4 text-primary" /> Profile strength
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-end justify-between">
                <span className="text-3xl font-semibold tabular-nums">{completion.percent}%</span>
                <span className="text-xs text-muted-foreground">
                  {completion.percent === 100 ? "All set" : "Keep going"}
                </span>
              </div>
              <Progress value={completion.percent} className="h-2" />
              {completion.missing.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-muted-foreground">
                  {completion.missing.map((item) => (
                    <li key={item} className="flex items-start gap-1.5">
                      <span className="mt-1 size-1.5 shrink-0 rounded-full bg-muted-foreground/50" />
                      Add {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="flex items-center gap-1.5 text-xs text-success">
                  <CheckCircle2 className="size-3.5" /> Your profile is complete.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Live preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start gap-3">
                <Avatar className="size-12">
                  {watched.image && <AvatarImage src={watched.image} alt={watched.name} />}
                  <AvatarFallback>{initials(watched.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{watched.name || "Your name"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[watched.educationLevel, watched.institution].filter(Boolean).join(" · ") ||
                      "Add your institution"}
                  </p>
                  <Badge
                    variant={watched.visibility === "public" ? "success" : "outline"}
                    className="mt-1.5"
                  >
                    {watched.visibility === "public" ? "Public" : "Private"}
                  </Badge>
                </div>
              </div>
              <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">
                {watched.bio || "Your bio will appear here."}
              </p>
              <div className="mt-3 flex flex-wrap gap-1">
                {watched.subjects.slice(0, 4).map((subject) => (
                  <Badge key={subject} variant="secondary">
                    {subject}
                  </Badge>
                ))}
                {watched.subjects.length === 0 && (
                  <span className="text-xs text-muted-foreground">No subjects selected</span>
                )}
              </div>
              <Button asChild variant="outline" size="sm" className="mt-4 w-full">
                <Link href={`/scholars?q=${encodeURIComponent(watched.name)}`}>
                  <UserCircle className="size-4" /> See how discovery looks
                </Link>
              </Button>
            </CardContent>
          </Card>

          <div className="rounded-xl border bg-muted/25 p-4 text-xs leading-relaxed text-muted-foreground">
            Your email is never shown publicly. Partners you accept can see it so you can arrange
            study sessions.
          </div>
        </aside>
      </div>
    </div>
  );
}
