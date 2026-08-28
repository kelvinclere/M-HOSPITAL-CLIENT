"use client";

import { useEffect } from "react";
import { Box, CircularProgress, CssBaseline, Stack, ThemeProvider, Typography } from "@mui/material";
import { useRouter } from "next/navigation";
import { AuthPanel } from "@/src/features/auth/AuthPanel";
import { AuthProvider, useAuth } from "@/src/features/auth/AuthContext";
import { appTheme } from "@/src/theme/appTheme";

type AuthRoutePageProps = {
  initialMode: "login" | "register";
};

function AuthRouteContent({ initialMode }: AuthRoutePageProps) {
  const router = useRouter();
  const { status } = useAuth();

  useEffect(() => {
    if (status === "authenticated") router.replace("/");
  }, [router, status]);

  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      {status === "loading" || status === "authenticated" ? (
        <Box sx={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", bgcolor: "#F4F6F7" }}>
          <Stack spacing={2} sx={{ alignItems: "center" }}>
            <CircularProgress />
            <Typography color="text.secondary">
              {status === "authenticated" ? "Taking you to your dashboard..." : "Checking your session..."}
            </Typography>
          </Stack>
        </Box>
      ) : (
        <AuthPanel
          key={initialMode}
          initialMode={initialMode}
          onModeChange={(mode) => router.push(mode === "login" ? "/login" : "/register")}
        />
      )}
    </ThemeProvider>
  );
}

export function AuthRoutePage(props: AuthRoutePageProps) {
  return (
    <AuthProvider>
      <AuthRouteContent {...props} />
    </AuthProvider>
  );
}
