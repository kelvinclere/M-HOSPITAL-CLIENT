"use client";

import { useState } from "react";
import Image from "next/image";
import NextLink from "next/link";
import { ArrowBack, LockOutlined } from "@mui/icons-material";
import { Box, Button, Grid, Stack, Typography } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import { BrandLogo } from "@/src/components/BrandLogo";
import { LoginPage } from "@/src/features/auth/loginPage";
import { RegisterPage } from "@/src/features/auth/registerPage";

type AuthPanelProps = {
  initialMode?: "login" | "register";
  onModeChange?: (mode: "login" | "register") => void;
};

const authHeadingFont = "var(--font-heading), var(--font-body), Inter, sans-serif";

const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: none; }
`;

const floatSlow = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-12px); }
`;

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

  const enter = (delay: number) => ({
    animation: `${fadeUp} 600ms cubic-bezier(0.2, 0.7, 0.2, 1) ${delay}ms both`,
    "@media (prefers-reduced-motion: reduce)": { animation: "none" },
  });

  return (
    <Grid container sx={{ minHeight: "100dvh", bgcolor: "#FFFFFF" }}>
      {/* Form side */}
      <Grid
        size={{ xs: 12, md: 6 }}
        sx={{
          display: "flex",
          flexDirection: "column",
          minHeight: "100dvh",
          px: { xs: 2.5, sm: 6, lg: 8 },
          py: { xs: 2.5, md: 2.5 },
          background: "radial-gradient(circle at 0% 0%, rgba(17,94,89,0.08), transparent 40%), radial-gradient(circle at 100% 100%, rgba(240,149,55,0.07), transparent 40%), #F3F6F7",
        }}
      >
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
          <NextLink href="/" aria-label="Teladoc home" style={{ display: "flex" }}>
            <BrandLogo width={150} priority />
          </NextLink>
          <Button
            component={NextLink}
            href="/"
            startIcon={<ArrowBack />}
            sx={{
              color: "text.secondary",
              borderRadius: 999,
              px: 1.75,
              "& .MuiButton-startIcon": { transition: "transform 180ms ease" },
              "&:hover": { color: "primary.main", bgcolor: "rgba(17,94,89,0.06)" },
              "&:hover .MuiButton-startIcon": { transform: "translateX(-3px)" },
            }}
          >
            Back to home
          </Button>
        </Stack>

        <Box sx={{ flex: 1, display: "flex", alignItems: "center", py: { xs: 3, md: 2.5 } }}>
          <Stack
            spacing={{ xs: 2.5, md: 3 }}
            sx={{
              width: "100%",
              maxWidth: isLogin ? 480 : 640,
              mx: "auto",
              px: { xs: 3, sm: 4 },
              py: { xs: 3, sm: 3.5 },
              borderRadius: 2,
              bgcolor: "white",
              border: "1px solid rgba(20,33,61,0.07)",
              boxShadow: "0 24px 60px rgba(11,70,66,0.09), 0 2px 6px rgba(20,33,61,0.04)",
            }}
          >
            <Stack spacing={0.75} sx={{ ...enter(0), textAlign: "center", alignItems: "center" }}>
              <Typography
                component="h1"
                sx={{ fontFamily: authHeadingFont, fontWeight: 800, fontSize: { xs: "1.9rem", md: "2.2rem" }, lineHeight: 1.1, letterSpacing: "-0.03em", color: "text.primary" }}
              >
                {isLogin ? "Welcome back" : "Let’s get you set up"}
              </Typography>
              <Typography color="text.secondary" sx={{ fontSize: 15.5, lineHeight: 1.55, maxWidth: 360 }}>
                {isLogin
                  ? "Enter your details to access your secure care workspace."
                  : "Join as a client or healthcare professional. Your personal information stays private."}
              </Typography>
            </Stack>

            <Box sx={enter(120)}>
              {isLogin ? (
                <LoginPage onRegisterClick={() => changeMode("register")} />
              ) : (
                <RegisterPage onLoginClick={() => changeMode("login")} />
              )}
            </Box>
          </Stack>
        </Box>

        <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", justifyContent: "center", color: "text.secondary" }}>
          <LockOutlined sx={{ fontSize: 15 }} />
          <Typography variant="caption">© {new Date().getFullYear()} Teladoc. Your care, connected.</Typography>
        </Stack>
      </Grid>

      {/* Visual side */}
      <Grid
        size={{ xs: 12, md: 6 }}
        sx={{
          display: { xs: "none", md: "flex" },
          position: "sticky",
          top: 0,
          height: "100dvh",
        }}
      >
        <Box
          sx={{
            position: "relative",
            overflow: "hidden",
            flex: 1,
            display: "flex",
            flexDirection: "column",
            color: "white",
            p: { md: 5, lg: 6 },
            background: "radial-gradient(circle at 80% 0%, rgba(240,149,55,0.22), transparent 38%), linear-gradient(150deg, #0B4642 0%, #115E59 55%, #1B7D74 100%)",
          }}
        >
          <Box aria-hidden sx={{ position: "absolute", width: 560, height: 560, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.07)", left: -220, bottom: -300 }} />
          <Box aria-hidden sx={{ position: "absolute", width: 360, height: 360, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.07)", left: -120, bottom: -200 }} />

          <Box
            sx={{
              position: "relative",
              flex: 1,
              minHeight: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              "&::before": {
                content: "''",
                position: "absolute",
                width: "60%",
                aspectRatio: "1",
                borderRadius: "50%",
                background: "radial-gradient(circle, rgba(74,222,128,0.2), rgba(74,222,128,0) 70%)",
                filter: "blur(14px)",
              },
            }}
          >
            <Box
              sx={{
                position: "relative",
                height: "100%",
                maxHeight: 460,
                aspectRatio: "727 / 904",
                animation: `${floatSlow} 8s ease-in-out infinite`,
                "@media (prefers-reduced-motion: reduce)": { animation: "none" },
              }}
            >
              <Image
                src="/assets/kenya-network.svg"
                alt="Network map of Kenya showing connected care locations"
                fill
                unoptimized
                priority
                sizes="460px"
                style={{ objectFit: "contain", filter: "drop-shadow(0 24px 48px rgba(0,0,0,0.28))" }}
              />
            </Box>
          </Box>

          <Box sx={{ position: "relative", maxWidth: 560, mt: 3 }}>
            <Typography
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 1,
                color: "#FFC27A",
                fontSize: 12,
                fontWeight: 800,
                letterSpacing: 2,
                textTransform: "uppercase",
              }}
            >
              <Box component="span" sx={{ width: 22, height: 2, borderRadius: 2, bgcolor: "secondary.main" }} />
              Care that stays connected
            </Typography>
            <Typography
              sx={{
                fontFamily: authHeadingFont,
                fontWeight: 800,
                color: "white",
                mt: 1.25,
                fontSize: { md: "2.3rem", lg: "2.6rem" },
                lineHeight: 1.1,
                letterSpacing: "-0.03em",
              }}
            >
              Welcome to your secure care workspace.
            </Typography>
            <Typography sx={{ color: "rgba(255,255,255,0.78)", mt: 1.5, fontSize: 16.5, lineHeight: 1.65 }}>
              Meet qualified professionals, manage appointments, and continue your care with confidence.
            </Typography>
            <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap", mt: 2.5 }}>
              {["Private client access", "Professional dashboards", "Secure follow-up support"].map((item) => (
                <Stack
                  key={item}
                  direction="row"
                  spacing={0.75}
                  sx={{ alignItems: "center", px: 1.5, py: 0.75, borderRadius: 999, bgcolor: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.14)" }}
                >
                  <LockOutlined sx={{ fontSize: 15, color: "#F09537" }} />
                  <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.9)", fontWeight: 650 }}>{item}</Typography>
                </Stack>
              ))}
            </Stack>
          </Box>
        </Box>
      </Grid>
    </Grid>
  );
}
