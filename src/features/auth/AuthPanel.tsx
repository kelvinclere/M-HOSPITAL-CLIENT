"use client";

import { useState } from "react";
import NextLink from "next/link";
import { ArrowBack, LockOutlined } from "@mui/icons-material";
import { Box, Button, Chip, Grid, Paper, Stack, Typography } from "@mui/material";
import { BrandLogo } from "@/src/components/BrandLogo";
import { LoginPage } from "@/src/features/auth/loginPage";
import { RegisterPage } from "@/src/features/auth/registerPage";

type AuthPanelProps = {
  initialMode?: "login" | "register";
  onModeChange?: (mode: "login" | "register") => void;
};

export function AuthPanel({ initialMode = "login", onModeChange }: AuthPanelProps) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);

  function changeMode(nextMode: "login" | "register") {
    if (onModeChange) {
      onModeChange(nextMode);
      return;
    }

    setMode(nextMode);
  }

  return (
    <Grid container sx={{ minHeight: "100dvh", bgcolor: "#F4F6F7" }}>
      <Grid
        size={{ xs: 12, md: mode === "login" ? 5 : 7 }}
        sx={{
          display: "flex",
          alignItems: "center",
          px: { xs: 2, sm: 5, md: 6, lg: 9 },
          py: { xs: 3, md: 5 },
          background:
            "radial-gradient(circle at 10% 10%, rgba(17,94,89,0.07), transparent 34%), #F7F9FA",
        }}
      >
        <Stack spacing={3} sx={{ width: "100%", maxWidth: mode === "login" ? 500 : 820, mx: "auto" }}>
          <Stack spacing={1.1} sx={{ alignItems: "center", textAlign: "center" }}>
            <BrandLogo width={196} priority />
            <Typography variant="h3" sx={{ fontSize: { xs: "2rem", md: "2.45rem" }, pt: 0.8 }}>
              {mode === "login" ? "Sign in to continue" : "Create your account"}
            </Typography>
            <Typography color="text.secondary">
              {mode === "login" ? "Secure access to your care workspace." : "Join as a client or healthcare professional."}
            </Typography>
          </Stack>

          <Paper
            variant="outlined"
            sx={{
              position: "relative",
              overflow: "hidden",
              p: { xs: 2.5, sm: 4 },
              minHeight: mode === "login" ? { sm: 430 } : undefined,
              display: "flex",
              alignItems: "center",
              borderRadius: 3.5,
              bgcolor: "rgba(255,255,255,0.96)",
              boxShadow: "0 24px 70px rgba(20,33,61,0.11)",
              borderColor: "rgba(20,33,61,0.09)",
            }}
          >
            <Box
              aria-hidden="true"
              sx={{
                position: "absolute",
                inset: "0 0 auto",
                height: 4,
                background: "linear-gradient(90deg, #115E59 0%, #1A8D85 66%, #F09537 100%)",
              }}
            />
            <Stack spacing={3} sx={{ width: "100%" }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: "center", justifyContent: "space-between" }}>
                <Box>
                  <Typography variant="overline" sx={{ color: "primary.main", fontWeight: 900, letterSpacing: 1.4 }}>
                    {mode === "login" ? "SECURE LOGIN" : "ACCOUNT REGISTRATION"}
                  </Typography>
                  <Typography variant="h5" sx={{ mt: 0.15, mb: 0.35 }}>
                    {mode === "login" ? "Welcome back" : "Let’s get you set up"}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55 }}>
                    {mode === "login" ? "Enter your details to access your account." : "Your personal information stays private."}
                  </Typography>
                </Box>
                <Button
                  component={NextLink}
                  href="/"
                  variant="outlined"
                  color="inherit"
                  startIcon={<ArrowBack />}
                  sx={{ flexShrink: 0, borderColor: "rgba(20,33,61,0.14)", borderRadius: 2 }}
                >
                  Back
                </Button>
              </Stack>

              {mode === "login" ? (
                <LoginPage onRegisterClick={() => changeMode("register")} />
              ) : (
                <RegisterPage onLoginClick={() => changeMode("login")} />
              )}
            </Stack>
          </Paper>
        </Stack>
      </Grid>

      <Grid
        size={{ xs: 12, md: mode === "login" ? 7 : 5 }}
        sx={{
          display: { xs: "none", md: "flex" },
          position: "sticky",
          top: 0,
          height: "100dvh",
          p: { md: 4, lg: 5 },
          color: "white",
          backgroundImage:
            "linear-gradient(180deg, rgba(17,94,89,0.08) 5%, rgba(17,94,89,0.36) 52%, rgba(11,70,66,0.94) 100%), url('/assets/landing1.png')",
          backgroundPosition: "74% center",
          backgroundSize: "cover",
        }}
      >
        <Stack spacing={3} sx={{ justifyContent: "flex-end", width: "100%" }}>
          <Box sx={{ maxWidth: 560 }}>
            <Typography
              variant="overline"
              sx={{
                display: "inline-flex",
                width: "fit-content",
                color: "white",
                bgcolor: "secondary.main",
                border: "1px solid rgba(255,255,255,0.3)",
                borderRadius: 999,
                px: 1.6,
                py: 0.45,
                fontWeight: 900,
                letterSpacing: 2,
                boxShadow: "0 8px 22px rgba(8,45,42,0.2)",
              }}
            >
              CARE THAT STAYS CONNECTED
            </Typography>
            <Typography variant="h2" sx={{ color: "white", mt: 1, fontSize: { md: "2.6rem", lg: "3.2rem" }, lineHeight: 1.08 }}>
              Welcome to your secure care workspace.
            </Typography>
            <Typography sx={{ color: "rgba(255,255,255,0.78)", mt: 1.5, fontSize: 17, lineHeight: 1.65 }}>
              Meet qualified professionals, manage appointments, and continue your care with confidence.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
            {["Private client access", "Professional dashboards", "Secure follow-up support"].map((item) => (
              <Chip
                key={item}
                icon={<LockOutlined />}
                label={item}
                sx={{
                  bgcolor: "rgba(255,255,255,0.14)",
                  color: "white",
                  border: "1px solid rgba(255,255,255,0.2)",
                  backdropFilter: "blur(8px)",
                  "& .MuiChip-icon": { color: "secondary.main" },
                }}
              />
            ))}
          </Stack>
        </Stack>
      </Grid>
    </Grid>
  );
}
