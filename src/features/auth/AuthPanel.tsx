"use client";

import { useState } from "react";
import NextLink from "next/link";
import { ArrowBack, LockOutlined } from "@mui/icons-material";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import { BrandLogo } from "@/src/components/BrandLogo";
import { LoginPage } from "@/src/features/auth/loginPage";
import { RegisterPage } from "@/src/features/auth/registerPage";
import { tokens } from "@/src/theme/appTheme";

type AuthPanelProps = {
  initialMode?: "login" | "register";
  onModeChange?: (mode: "login" | "register") => void;
};

export function AuthPanel({ initialMode = "login", onModeChange }: AuthPanelProps) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const isLogin = mode === "login";

  function changeMode(nextMode: "login" | "register") {
    if (onModeChange) {
      onModeChange(nextMode);
      return;
    }

    setMode(nextMode);
  }

  return (
    <Box sx={{ minHeight: "100dvh", display: "flex", flexDirection: "column", bgcolor: tokens.bg }}>
      <Stack
        direction="row"
        sx={{ width: "100%", maxWidth: 1200, mx: "auto", height: 64, px: { xs: 2, sm: 3, md: 4 }, alignItems: "center", justifyContent: "space-between" }}
      >
        <Box component={NextLink} href="/" aria-label="Home" sx={{ display: "flex" }}>
          <BrandLogo width={124} priority />
        </Box>
        <Button component={NextLink} href="/" color="inherit" startIcon={<ArrowBack fontSize="small" />}>
          Back to home
        </Button>
      </Stack>

      <Box sx={{ flex: 1, display: "flex", alignItems: { sm: "center" }, justifyContent: "center", px: 2, py: { xs: 3, sm: 5 } }}>
        <Paper
          variant="outlined"
          sx={{
            width: "100%",
            maxWidth: isLogin ? 420 : 560,
            p: { xs: 3, sm: 4 },
            borderRadius: 3.5,
            boxShadow: "0 1px 3px rgba(16,24,40,0.05), 0 12px 24px -12px rgba(16,24,40,0.08)",
          }}
        >
          <Box sx={{ mb: 3 }}>
            <Typography component="h1" variant="h3">
              {isLogin ? "Welcome back" : "Create your account"}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
              {isLogin
                ? "Sign in to your secure care workspace."
                : "Join as a client or a healthcare professional. Your information stays private."}
            </Typography>
          </Box>

          {isLogin ? (
            <LoginPage onRegisterClick={() => changeMode("register")} />
          ) : (
            <RegisterPage onLoginClick={() => changeMode("login")} />
          )}
        </Paper>
      </Box>

      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", justifyContent: "center", color: "text.secondary", pb: 3 }}>
        <LockOutlined sx={{ fontSize: 14 }} />
        <Typography variant="caption">Encrypted and private · © {new Date().getFullYear()} Teladoc</Typography>
      </Stack>
    </Box>
  );
}
