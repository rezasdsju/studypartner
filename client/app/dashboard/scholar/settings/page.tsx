"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import {
  Check,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Save,
  Settings,
  Sun,
  UserCircle,
} from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiSend, errorMessage } from "@/lib/api";
import { initials, cn } from "@/lib/utils";
import { signOut } from "@/lib/auth-client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { ImageUploader } from "@/components/shared/image-uploader";
import { PageHeader } from "@/components/shared/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import type { ScholarProfile, User } from "@/types";

const themes = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

export default function ScholarSettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();
  const { user } = useCurrentUser();
  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  const query = useQuery({
    queryKey: ["scholars", "me"],
    queryFn: () => apiGet<{ user: User; profile: ScholarProfile | null }>("/api/scholars/me"),
  });

  useEffect(() => {
    if (!query.data) return;
    setName(query.data.user.name ?? "");
    setImage(query.data.user.image ?? "");
  }, [query.data]);

  const update = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiSend<{ user: User; profile: ScholarProfile | null }>("/api/scholars/me", "PATCH", payload),
    onSuccess: (data) => {
      toast.success("Settings saved");
      queryClient.setQueryData(["scholars", "me"], data);
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const visibility = query.data?.profile?.visibility ?? "public";

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      queryClient.clear();
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        description="Manage your account details, privacy, and appearance. Profile content like subjects and availability lives on your profile page."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/scholar/profile">
              <UserCircle className="size-4" /> Edit full profile
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {query.isLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <Avatar className="size-12">
                    {image && <AvatarImage src={image} alt={name || "Scholar"} />}
                    <AvatarFallback>{initials(name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{query.data?.user.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {query.data?.user.email}
                    </p>
                    <Badge variant="secondary" className="mt-1 capitalize">
                      {user?.role ?? "scholar"}
                    </Badge>
                  </div>
                </div>

                <ImageUploader
                  value={image}
                  onChange={setImage}
                  name={name || "Scholar"}
                  description="Update your profile photo. Upload an image or paste a URL."
                />

                <div className="space-y-1.5">
                  <Label htmlFor="settings-name">Display name</Label>
                  <Input
                    id="settings-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your name"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Email address</Label>
                  <Input value={query.data?.user.email ?? ""} disabled readOnly />
                  <p className="text-[11px] text-muted-foreground">
                    Email changes are not available in-app. Contact support if you need help.
                  </p>
                </div>

                <Button
                  onClick={() => update.mutate({ name, image })}
                  disabled={update.isPending || name.trim().length < 2}
                >
                  {update.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Save className="size-4" />
                  )}
                  Save account
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Settings className="size-4 text-muted-foreground" /> Privacy
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start justify-between gap-4 rounded-xl border p-4">
                <div className="space-y-1">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    {visibility === "public" ? (
                      <Eye className="size-4 text-primary" />
                    ) : (
                      <EyeOff className="size-4 text-muted-foreground" />
                    )}
                    {visibility === "public" ? "Public profile" : "Private profile"}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {visibility === "public"
                      ? "Your profile appears in the scholar directory and can be discovered by other scholars."
                      : "Your profile is hidden from discovery. Only you, admins, and existing partners can see it."}
                  </p>
                </div>
                <Switch
                  checked={visibility === "public"}
                  disabled={update.isPending}
                  onCheckedChange={(checked) =>
                    update.mutate({ visibility: checked ? "public" : "private" })
                  }
                  aria-label="Toggle public profile"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Appearance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-2">
                {themes.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setTheme(item.value)}
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-xl border p-3 text-xs font-medium transition-colors",
                      theme === item.value
                        ? "border-primary/40 bg-primary/5 text-primary"
                        : "text-muted-foreground hover:border-primary/20 hover:text-foreground",
                    )}
                  >
                    <item.icon className="size-5" />
                    {item.label}
                    {theme === item.value && <Check className="size-3" />}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-muted-foreground">
                Your theme preference is stored in this browser.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Session</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Sign out of this browser. You can sign back in at any time.
              </p>
              <Button variant="outline" onClick={handleSignOut} disabled={signingOut}>
                {signingOut ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <LogOut className="size-4" />
                )}
                Sign out
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
