"use client";

import { useState } from "react";
import { HealthAndSafety, LockOutlined } from "@mui/icons-material";
import { Avatar, Box, Chip, Grid, Stack, Typography } from "@mui/material";
import { LoginPage } from "@/src/features/auth/loginPage";
import { RegisterPage } from "@/src/features/auth/registerPage";

type AuthPanelProps = {
  initialMode?: "login" | "register";
};

export function AuthPanel({ initialMode = "login" }: AuthPanelProps) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);

  return (
    <Grid container sx={{ minHeight: { md: 560 } }}>
      <Grid
        size={{ xs: 12, md: 5 }}
        sx={{
          display: { xs: "none", md: "flex" },
          p: 3,
          color: "white",
          background:
            "linear-gradient(155deg, rgba(0, 109, 119, 0.96), rgba(20, 33, 61, 0.92)), url('https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=900&q=80') center/cover",
        }}
      >
        <Stack spacing={3} sx={{ justifyContent: "space-between", width: "100%" }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <Avatar sx={{ width: 52, height: 52, bgcolor: "white", color: "primary.main" }}>
                <HealthAndSafety />
              </Avatar>
              <Box>
                <Typography variant="h5">M-Hospital</Typography>
                <Typography sx={{ color: "rgba(255,255,255,0.76)" }}>Virtual care access</Typography>
              </Box>
            </Stack>
            <Typography variant="h3" sx={{ color: "white", lineHeight: 1.08 }}>
              Welcome to your secure care workspace.
            </Typography>
          </Stack>

          <Stack spacing={1.2}>
            {["Private client access", "Professional dashboards", "Secure follow-up support"].map((item) => (
              <Chip
                key={item}
                icon={<LockOutlined />}
                label={item}
                sx={{
                  justifyContent: "flex-start",
                  bgcolor: "rgba(255,255,255,0.14)",
                  color: "white",
                  border: "1px solid rgba(255,255,255,0.18)",
                  "& .MuiChip-icon": { color: "white" },
                }}
              />
            ))}
          </Stack>
        </Stack>
      </Grid>

      <Grid size={{ xs: 12, md: 7 }} sx={{ p: { xs: 2.5, sm: 3, md: 4 } }}>
        <Stack spacing={2.5}>
          <Stack spacing={1.5} sx={{ alignItems: "center", textAlign: "center" }}>
            <Box>
              <Typography variant="h5">{mode === "login" ? "Welcome back" : "Create your account"}</Typography>
              <Avatar sx={{ width: 64, height: 64, bgcolor: "primary.main", mx: "auto", my: 1.5 }}>
                <HealthAndSafety />
              </Avatar>
              <Typography color="text.secondary">
                {mode === "login" ? "Sign in to continue to M-Hospital." : "Register as a client or doctor to get started."}
              </Typography>
            </Box>
          </Stack>

          {mode === "login" ? <LoginPage onRegisterClick={() => setMode("register")} /> : <RegisterPage />}
        </Stack>
      </Grid>
    </Grid>
  );
}
