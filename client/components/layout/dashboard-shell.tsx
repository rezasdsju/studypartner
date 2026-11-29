"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  CalendarClock,
  ChevronDown,
  ExternalLink,
  Flag,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  UserCircle,
  UserPlus,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { NotificationBell } from "@/components/shared/notification-bell";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCurrentUser } from "@/hooks/use-current-user";
import { signOut } from "@/lib/auth-client";
import { NAV_ADMIN, NAV_SCHOLAR } from "@/lib/constants";
import { cn } from "@/lib/utils";

const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard,
  Search,
  Users,
  UserPlus,
  UsersRound,
  CalendarClock,
  Library,
  UserCircle,
  Flag,
  Settings,
};

export function DashboardShell({
  role,
  children,
}: {
  role: "scholar" | "admin";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  const nav = role === "admin" ? NAV_ADMIN : NAV_SCHOLAR;
  const activeItem = [...nav]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) =>
      item.href === `/dashboard/${role}` ? pathname === item.href : pathname.startsWith(item.href),
    );

  const isActive = (href: string) =>
    href === `/dashboard/${role}` ? pathname === href : pathname.startsWith(href);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      queryClient.clear();
      router.push("/sign-in");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const NavLinks = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="flex flex-1 flex-col gap-0.5 px-3">
      {nav.map((item) => {
        const Icon = iconMap[item.icon] ?? LayoutDashboard;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              isActive(item.href) &&
                "bg-sidebar-primary/10 text-sidebar-primary hover:bg-sidebar-primary/15",
            )}
          >
            <Icon
              className={cn(
                "size-4 shrink-0 opacity-75 transition-opacity group-hover:opacity-100",
                isActive(item.href) && "opacity-100",
              )}
            />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-muted/20">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-16 items-center px-5">
          <Logo href={role === "admin" ? "/dashboard/admin" : "/dashboard/scholar"} />
        </div>
        <div className="mx-5 mb-3 flex items-center gap-2 rounded-lg bg-sidebar-accent/60 px-3 py-2 text-xs font-medium text-sidebar-accent-foreground">
          {role === "admin" ? <ShieldCheck className="size-3.5" /> : <Users className="size-3.5" />}
          {role === "admin" ? "Administrator workspace" : "Scholar workspace"}
        </div>
        <NavLinks />
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
            <UserAvatar name={user?.name} image={user?.image} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user?.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label="Sign out"
            >
              <LogOut className="size-4" />
            </Button>
          </div>
          <Link
            href="/"
            className="mt-1 flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ExternalLink className="size-3.5" /> Back to public site
          </Link>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="lg:hidden" aria-label="Open navigation">
                <Menu className="size-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex w-[86%] max-w-xs flex-col p-0">
              <SheetHeader className="border-b p-5">
                <SheetTitle>
                  <Logo
                    href={role === "admin" ? "/dashboard/admin" : "/dashboard/scholar"}
                  />
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-1 flex-col py-3">
                <NavLinks onNavigate={() => setMobileOpen(false)} />
                <div className="mt-auto border-t p-4">
                  <div className="mb-3 flex items-center gap-2.5">
                    <UserAvatar name={user?.name} image={user?.image} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{user?.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleSignOut}
                    disabled={signingOut}
                  >
                    <LogOut className="size-4" /> Sign out
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{activeItem?.label ?? "Dashboard"}</p>
            <p className="hidden text-xs text-muted-foreground sm:block">
              {role === "admin" ? "Platform administration" : "Your study workspace"}
            </p>
          </div>

          <div className="flex items-center gap-1">
            {role === "scholar" && <NotificationBell />}
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="ml-1 flex items-center gap-2 rounded-full border border-transparent p-0.5 pr-1.5 transition hover:bg-muted">
                  <UserAvatar name={user?.name} image={user?.image} className="size-8" />
                  <ChevronDown className="size-3.5 text-muted-foreground" />
                  <span className="sr-only">Account menu</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="text-foreground">
                  <span className="block truncate text-sm">{user?.name}</span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">
                    {user?.email}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {role === "scholar" ? (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/scholar/profile">
                        <UserCircle className="size-4" /> My profile
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/scholar/settings">
                        <Settings className="size-4" /> Settings
                      </Link>
                    </DropdownMenuItem>
                  </>
                ) : (
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/admin/settings">
                      <Settings className="size-4" /> Platform settings
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                  <Link href="/">
                    <ExternalLink className="size-4" /> Public site
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={(event) => {
                    event.preventDefault();
                    void handleSignOut();
                  }}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="size-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
