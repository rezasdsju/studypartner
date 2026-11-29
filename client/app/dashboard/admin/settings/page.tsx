"use client";

import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertCircle,
  Cloud,
  Database,
  Globe,
  HardDrive,
  KeyRound,
  RefreshCw,
  Server,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { apiGet, errorMessage } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { initials } from "@/lib/utils";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminActivity, PlatformSettings } from "@/types";

function SettingRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b py-2.5 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="break-all text-sm sm:text-right">{value}</span>
    </div>
  );
}

function EnabledBadge({ enabled }: { enabled: boolean }) {
  return (
    <Badge variant={enabled ? "success" : "secondary"}>
      {enabled ? "Enabled" : "Disabled"}
    </Badge>
  );
}

export default function AdminSettingsPage() {
  const settingsQuery = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: () => apiGet<PlatformSettings>("/api/admin/settings"),
  });

  const activitiesQuery = useQuery({
    queryKey: ["admin", "activities"],
    queryFn: () => apiGet<AdminActivity[]>("/api/admin/activities"),
  });

  const settings = settingsQuery.data;

  function refreshAll() {
    void settingsQuery.refetch();
    void activitiesQuery.refetch();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Platform settings"
        description="Read-only configuration for the running StudyPartner API. Change these values through server environment variables and restart the API."
        actions={
          <Button
            variant="outline"
            onClick={refreshAll}
            disabled={settingsQuery.isFetching || activitiesQuery.isFetching}
          >
            <RefreshCw
              className={
                settingsQuery.isFetching || activitiesQuery.isFetching
                  ? "size-4 animate-spin"
                  : "size-4"
              }
            />
            Refresh
          </Button>
        }
      />

      {settingsQuery.isError ? (
        <EmptyState
          icon={AlertCircle}
          title="Couldn't load platform settings"
          description={errorMessage(settingsQuery.error)}
          action={
            <Button variant="outline" onClick={() => settingsQuery.refetch()}>
              Try again
            </Button>
          }
        />
      ) : settingsQuery.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-56 w-full rounded-xl" />
          ))}
        </div>
      ) : settings ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="size-4 text-primary" /> Application
              </CardTitle>
              <CardDescription>Identity and runtime of this deployment.</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <SettingRow label="App name" value={settings.appName} />
              <SettingRow
                label="Environment"
                value={<span className="capitalize">{settings.environment}</span>}
              />
              <SettingRow
                label="Database"
                value={<code className="text-xs">{settings.databaseName}</code>}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="size-4 text-primary" /> Authentication
              </CardTitle>
              <CardDescription>Sign-in methods available to scholars.</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <SettingRow label="Email & password" value={<EnabledBadge enabled />} />
              <SettingRow
                label="Google sign-in"
                value={<EnabledBadge enabled={settings.googleAuthEnabled} />}
              />
              <SettingRow
                label="API base URL"
                value={<code className="text-xs">{settings.apiBaseUrl}</code>}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HardDrive className="size-4 text-primary" /> File storage
              </CardTitle>
              <CardDescription>Where uploaded files and avatars are hosted.</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <SettingRow
                label="Provider"
                value={<span className="capitalize">{settings.fileStorageProvider}</span>}
              />
              <SettingRow
                label="Uploads"
                value={<EnabledBadge enabled={settings.uploadsEnabled} />}
              />
              <SettingRow
                label="Note"
                value={
                  <span className="text-xs text-muted-foreground">
                    External links are always supported, even when uploads are disabled.
                  </span>
                }
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="size-4 text-primary" /> Web client
              </CardTitle>
              <CardDescription>Origins allowed to talk to this API.</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <SettingRow
                label="Client origin"
                value={<code className="text-xs">{settings.clientOrigin}</code>}
              />
              <SettingRow
                label="Cookies"
                value={
                  <Badge variant="outline">
                    <ShieldCheck className="size-3" /> Same-site session
                  </Badge>
                }
              />
              <SettingRow
                label="Data store"
                value={
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Database className="size-3.5" /> MongoDB
                  </span>
                }
              />
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="size-4 text-primary" /> Recent admin activity
          </CardTitle>
          <CardDescription>
            The latest moderation and account actions recorded across the platform.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activitiesQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </div>
          ) : activitiesQuery.isError ? (
            <div className="flex flex-col items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
              <span className="flex items-center gap-1.5 text-destructive">
                <AlertCircle className="size-4" /> {errorMessage(activitiesQuery.error)}
              </span>
              <Button variant="outline" size="sm" onClick={() => activitiesQuery.refetch()}>
                Try again
              </Button>
            </div>
          ) : (activitiesQuery.data?.length ?? 0) === 0 ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Server className="size-4" /> No administrative activity has been recorded yet.
            </p>
          ) : (
            <ul className="divide-y">
              {activitiesQuery.data?.map((activity) => (
                <li key={activity.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <Avatar className="size-8">
                    <AvatarFallback>{initials(activity.user?.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{activity.message}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {activity.user?.name ?? "System"} · {activity.type.replaceAll("_", " ")} ·{" "}
                      {timeAgo(activity.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="border-dashed bg-muted/20">
        <CardContent className="flex items-start gap-3 p-4 text-sm text-muted-foreground">
          <Cloud className="mt-0.5 size-4 shrink-0" />
          <p>
            Configuration is loaded from <code className="text-xs">server/.env</code> at startup.
            Update the environment file and restart the API to apply changes. Secrets are never
            exposed through this page.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
