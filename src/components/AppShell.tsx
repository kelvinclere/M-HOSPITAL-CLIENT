"use client";

import { useState, type ReactElement, type ReactNode } from "react";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GroupsOutlined,
  HistoryOutlined,
  LogoutOutlined,
  MenuRounded,
  PersonOutline,
  PersonSearchOutlined,
  SelfImprovementOutlined,
  SpaceDashboardOutlined,
} from "@mui/icons-material";
import {
  Avatar,
  Box,
  Button,
  CssBaseline,
  Dialog,
  DialogActions,
  DialogContent,
  Drawer,
  IconButton,
  Stack,
  ThemeProvider,
  Tooltip,
  Typography,
} from "@mui/material";
import { BrandLogo } from "@/src/components/BrandLogo";
import { LoadingState } from "@/src/components/ui-kit";
import { AuthProvider, useAuth } from "@/src/features/auth/AuthContext";
import { appTheme, tokens } from "@/src/theme/appTheme";
import type { RoleKey } from "@/src/types/platform";

const SIDEBAR_WIDTH = 248;

const roleLabels: Record<RoleKey, string> = {
  client: "Patient",
  professional: "Clinician",
  organization: "Organization admin",
  admin: "Administrator",
};

type NavItem = { label: string; href: string; icon: ReactElement };

function navItemsFor(role: RoleKey): NavItem[] {
  const items: NavItem[] = [{ label: "Overview", href: "/", icon: <SpaceDashboardOutlined /> }];

  if (role === "client") {
    items.push({ label: "Find a professional", href: "/doctors", icon: <PersonSearchOutlined /> });
    items.push({ label: "Session history", href: "/sessions/completed", icon: <HistoryOutlined /> });
    items.push({ label: "Wellness check-in", href: "/virtual-care", icon: <SelfImprovementOutlined /> });
  } else {
    if (role === "professional") {
      items.push({ label: "Session history", href: "/sessions/completed", icon: <HistoryOutlined /> });
    }
    items.push({ label: "Professionals", href: "/doctors", icon: <GroupsOutlined /> });
  }

  items.push({ label: "Profile", href: "/profile", icon: <PersonOutline /> });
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

/** Theme + auth for a route. Every page renders inside this once. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <AuthProvider>{children}</AuthProvider>
    </ThemeProvider>
  );
}

function SidebarLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate: () => void }) {
  return (
    <Box
      component={NextLink}
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        px: 1.5,
        py: 1,
        borderRadius: 2,
        fontSize: 14,
        fontWeight: active ? 600 : 500,
        color: active ? tokens.brandDark : tokens.textSecondary,
        bgcolor: active ? tokens.brandSoft : "transparent",
        transition: "background-color 120ms ease, color 120ms ease",
        "& svg": { fontSize: 20, color: active ? tokens.brand : tokens.textMuted },
        "&:hover": { bgcolor: active ? tokens.brandSoft : tokens.surfaceMuted, color: active ? tokens.brandDark : tokens.text },
        "&:focus-visible": { outline: `2px solid ${tokens.brand}`, outlineOffset: -2 },
      }}
    >
      {item.icon}
      {item.label}
    </Box>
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
    <Stack sx={{ height: "100%", bgcolor: tokens.surface }}>
      <Box component={NextLink} href="/" sx={{ display: "flex", alignItems: "center", height: 64, px: 2.5 }}>
        <BrandLogo width={124} priority />
      </Box>

      <Stack component="nav" aria-label="Main" spacing={0.25} sx={{ px: 1.5, pt: 1 }}>
        {items.map((item) => (
          <SidebarLink key={item.href} item={item} active={pathname === item.href} onNavigate={() => setMobileOpen(false)} />
        ))}
      </Stack>

      <Box sx={{ mt: "auto", p: 1.5 }}>
        <Stack
          direction="row"
          spacing={1.25}
          sx={{ alignItems: "center", p: 1.25, borderRadius: 2, border: `1px solid ${tokens.border}` }}
        >
          <Avatar sx={{ width: 34, height: 34, fontSize: 13 }}>{initialsOf(user.full_name) || "U"}</Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.3 }} noWrap>
              {user.full_name}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block" }}>
              {roleLabels[dashboardRole]}
            </Typography>
          </Box>
          <Tooltip title="Log out">
            <IconButton size="small" aria-label="Log out" onClick={() => setConfirmLogout(true)}>
              <LogoutOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>
    </Stack>
  );

  return (
    <Box sx={{ minHeight: "100dvh", bgcolor: "background.default" }}>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{ display: { xs: "block", md: "none" }, "& .MuiDrawer-paper": { width: SIDEBAR_WIDTH, border: 0 } }}
      >
        {sidebar}
      </Drawer>
      <Box
        component="aside"
        sx={{
          display: { xs: "none", md: "block" },
          position: "fixed",
          inset: "0 auto 0 0",
          width: SIDEBAR_WIDTH,
          borderRight: `1px solid ${tokens.border}`,
          zIndex: 10,
        }}
      >
        {sidebar}
      </Box>

      <Box sx={{ pl: { md: `${SIDEBAR_WIDTH}px` } }}>
        <Stack
          direction="row"
          spacing={1}
          sx={{
            display: { xs: "flex", md: "none" },
            position: "sticky",
            top: 0,
            zIndex: 20,
            alignItems: "center",
            height: 56,
            px: 1,
            bgcolor: tokens.surface,
            borderBottom: `1px solid ${tokens.border}`,
          }}
        >
          <IconButton aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
            <MenuRounded />
          </IconButton>
          <Box component={NextLink} href="/" sx={{ display: "flex" }}>
            <BrandLogo width={104} />
          </Box>
        </Stack>
        <Box component="main">{children}</Box>
      </Box>

      <Dialog open={confirmLogout} onClose={() => setConfirmLogout(false)} fullWidth maxWidth="xs">
        <DialogContent sx={{ pt: 3 }}>
          <Typography variant="h5">Log out?</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
            You will need to sign in again to access your workspace.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="outlined" color="inherit" onClick={() => setConfirmLogout(false)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              setConfirmLogout(false);
              void logout().then(() => router.push("/"));
            }}
          >
            Log out
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export function PublicHeader() {
  const pathname = usePathname();
  const links = [
    { label: "Find a professional", href: "/doctors" },
    { label: "Wellness check-in", href: "/virtual-care" },
  ];

  return (
    <Box
      component="header"
      sx={{
        position: "sticky",
        top: 0,
        zIndex: 20,
        bgcolor: "rgba(255,255,255,0.9)",
        backdropFilter: "saturate(180%) blur(12px)",
        borderBottom: `1px solid ${tokens.border}`,
      }}
    >
      <Stack
        direction="row"
        spacing={2}
        sx={{ maxWidth: 1200, mx: "auto", height: 64, px: { xs: 2, sm: 3, md: 4 }, alignItems: "center" }}
      >
        <Box component={NextLink} href="/" aria-label="Home" sx={{ display: "flex" }}>
          <BrandLogo width={124} priority />
        </Box>
        <Box sx={{ flex: 1 }} />
        <Stack direction="row" spacing={0.5} sx={{ display: { xs: "none", md: "flex" } }}>
          {links.map((link) => (
            <Button
              key={link.href}
              component={NextLink}
              href={link.href}
              color="inherit"
              sx={{ fontWeight: 500, color: pathname === link.href ? "text.primary" : "text.secondary" }}
            >
              {link.label}
            </Button>
          ))}
        </Stack>
        <Button component={NextLink} href="/login" variant="contained">
          Sign in
        </Button>
      </Stack>
    </Box>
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
    <Box sx={{ minHeight: "100dvh", bgcolor: "background.default" }}>
      <PublicHeader />
      <Box component="main">{children}</Box>
    </Box>
  );
}
