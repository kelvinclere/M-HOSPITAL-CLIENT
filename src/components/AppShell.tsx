"use client";

import { useState, type ReactNode } from "react";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  UserRound,
  UserRoundSearch,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { BrandLogo } from "@/src/components/BrandLogo";
import { LoadingState } from "@/src/components/ui-kit";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/src/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/src/components/ui/avatar";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/src/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/src/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/src/features/auth/AuthContext";
import { cn } from "@/src/lib/utils";
import type { RoleKey } from "@/src/types/platform";

const roleLabels: Record<RoleKey, string> = {
  client: "Patient",
  professional: "Clinician",
  organization: "Organization admin",
  admin: "Administrator",
};

type NavItem = { label: string; href: string; icon: LucideIcon };

function navItemsFor(role: RoleKey): NavItem[] {
  const items: NavItem[] = [{ label: "Overview", href: "/", icon: LayoutDashboard }];

  if (role === "client") {
    items.push({ label: "Find a professional", href: "/doctors", icon: UserRoundSearch });
    items.push({ label: "Session history", href: "/sessions/completed", icon: History });
    items.push({ label: "Wellness check-in", href: "/virtual-care", icon: Sparkles });
  } else {
    if (role === "professional") {
      items.push({ label: "Session history", href: "/sessions/completed", icon: History });
    }
    items.push({ label: "Professionals", href: "/doctors", icon: UsersRound });
  }

  items.push({ label: "Profile", href: "/profile", icon: UserRound });
  return items;
}

export function initialsOf(name?: string | null) {
  return (name ?? "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

/** App-wide providers. Rendered once in the root layout. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider delayDuration={300}>
      <AuthProvider>{children}</AuthProvider>
    </TooltipProvider>
  );
}

function SidebarLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate: () => void }) {
  const Icon = item.icon;
  return (
    <NextLink
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "bg-accent font-semibold text-accent-foreground"
          : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className={cn("size-[18px]", active ? "text-primary" : "text-slate-400")} />
      {item.label}
    </NextLink>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, dashboardRole, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  if (!session || !dashboardRole) return <>{children}</>;

  const user = session.user;
  const items = navItemsFor(dashboardRole);

  const sidebar = (
    <div className="flex h-full flex-col bg-card">
      <NextLink href="/" className="flex h-16 items-center px-5">
        <BrandLogo width={124} priority />
      </NextLink>

      <nav aria-label="Main" className="flex flex-col gap-0.5 px-3 pt-2">
        {items.map((item) => (
          <SidebarLink key={item.href} item={item} active={pathname === item.href} onNavigate={() => setMobileOpen(false)} />
        ))}
      </nav>

      <div className="mt-auto p-3">
        <div className="flex items-center gap-2.5 rounded-lg border p-2.5">
          <Avatar className="size-8">
            <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
              {initialsOf(user.full_name) || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold leading-tight">{user.full_name}</div>
            <div className="truncate text-xs text-muted-foreground">{user.role === "super_admin" ? "Super admin" : roleLabels[dashboardRole]}</div>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Log out" onClick={() => setConfirmLogout(true)}>
                <LogOut />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Log out</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-background">
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[248px] gap-0 border-0 p-0 sm:max-w-[248px]">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          {sidebar}
        </SheetContent>
      </Sheet>

      <aside className="fixed inset-y-0 left-0 z-10 hidden w-[248px] border-r md:block">{sidebar}</aside>

      <div className="md:pl-[248px]">
        <div className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-card px-2 md:hidden">
          <Button variant="ghost" size="icon" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
            <Menu className="size-5" />
          </Button>
          <NextLink href="/" className="flex">
            <BrandLogo width={104} />
          </NextLink>
        </div>
        <main>{children}</main>
      </div>

      <AlertDialog open={confirmLogout} onOpenChange={setConfirmLogout}>
        <AlertDialogContent className="sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Log out?</AlertDialogTitle>
            <AlertDialogDescription>You will need to sign in again to access your workspace.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              onClick={() => void logout().then(() => router.push("/"))}
            >
              Log out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function PublicHeader() {
  const pathname = usePathname();
  const links = [
    { label: "Find a professional", href: "/doctors" },
    { label: "Wellness check-in", href: "/virtual-care" },
  ];

  return (
    <header className="sticky top-0 z-20 border-b bg-white/90 backdrop-blur-md backdrop-saturate-150">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-4 px-4 sm:px-6 md:px-8">
        <NextLink href="/" aria-label="Home" className="flex">
          <BrandLogo width={124} priority />
        </NextLink>
        <div className="flex-1" />
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Button
              key={link.href}
              asChild
              variant="ghost"
              className={cn(pathname === link.href ? "text-foreground" : "text-muted-foreground")}
            >
              <NextLink href={link.href}>{link.label}</NextLink>
            </Button>
          ))}
        </nav>
        <Button asChild>
          <NextLink href="/login">Sign in</NextLink>
        </Button>
      </div>
    </header>
  );
}

/**
 * Chooses the right frame for a page: the signed-in sidebar shell,
 * or the public header for visitors.
 */
export function SiteFrame({ children }: { children: ReactNode }) {
  const { status, dashboardRole } = useAuth();

  if (status === "loading") return <LoadingState fullPage label="Loading your workspace…" />;
  if (status === "authenticated" && dashboardRole) return <AppShell>{children}</AppShell>;

  return (
    <div className="min-h-dvh bg-background">
      <PublicHeader />
      <main>{children}</main>
    </div>
  );
}
