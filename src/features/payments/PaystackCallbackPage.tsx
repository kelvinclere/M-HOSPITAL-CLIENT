"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircleOutline, ErrorOutline, LockOutlined } from "@mui/icons-material";
import { Box, Button, CircularProgress, Paper, Stack, Typography } from "@mui/material";
import { AppProviders } from "@/src/components/AppShell";
import { BrandLogo } from "@/src/components/BrandLogo";
import { IconBadge } from "@/src/components/ui-kit";
import { useAuth } from "@/src/features/auth/AuthContext";
import { formatApiError, paymentApi } from "@/src/lib/api";
import { tokens } from "@/src/theme/appTheme";

type VerificationState = "verifying" | "success" | "error";

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { session, status } = useAuth();
  const reference = searchParams.get("reference") || searchParams.get("trxref");
  const [verificationState, setVerificationState] = useState<VerificationState>(reference ? "verifying" : "error");
  const [message, setMessage] = useState(reference ? "Restoring your secure session…" : "Paystack did not provide a transaction reference.");
  const started = useRef(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }
    if (status !== "authenticated" || !session || started.current) return;
    started.current = true;

    if (!reference) return;

    paymentApi.verifyPaystack(session.tokens.access_token, reference)
      .then(() => {
        setVerificationState("success");
        setMessage("Your payment has been confirmed. The doctor can now accept and schedule your request.");
      })
      .catch((error) => {
        setVerificationState("error");
        setMessage(formatApiError(error));
      });
  }, [reference, router, session, status]);

  const success = verificationState === "success";
  const failed = verificationState === "error";

  return (
    <Box component="main" sx={{ minHeight: "100dvh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", px: 2, py: 6, bgcolor: tokens.bg }}>
      <Box sx={{ mb: 3 }}>
        <BrandLogo width={124} priority />
      </Box>
      <Paper variant="outlined" sx={{ width: "100%", maxWidth: 440, p: { xs: 3, sm: 4 }, boxShadow: tokens.shadowSm }}>
        <Stack spacing={2.5} sx={{ alignItems: "center", textAlign: "center" }}>
          {success ? (
            <IconBadge tone="success" size={48}><CheckCircleOutline /></IconBadge>
          ) : failed ? (
            <IconBadge tone="danger" size={48}><ErrorOutline /></IconBadge>
          ) : (
            <Box sx={{ height: 48, display: "grid", placeItems: "center" }}>
              <CircularProgress size={28} />
            </Box>
          )}
          <Box>
            <Typography component="h1" variant="h3">
              {success ? "Payment confirmed" : failed ? "Payment needs attention" : "Verifying payment"}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {message}
            </Typography>
          </Box>
          {reference ? (
            <Typography variant="caption" sx={{ px: 1.25, py: 0.5, borderRadius: 1.5, bgcolor: tokens.surfaceMuted, border: `1px solid ${tokens.border}`, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", color: "text.secondary", overflowWrap: "anywhere" }}>
              Ref: {reference}
            </Typography>
          ) : null}
          <Button fullWidth variant="contained" size="large" onClick={() => router.push("/")} disabled={!success && !failed}>
            {success ? "Return to dashboard" : failed ? "Return and try again" : "Please wait…"}
          </Button>
          <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", textAlign: "left" }}>
            <LockOutlined sx={{ fontSize: 15, color: tokens.textMuted, mt: 0.2 }} />
            <Typography variant="caption" color="text.secondary">
              Your request is only marked paid after we confirm the reference, amount, currency, and status with Paystack.
            </Typography>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}

export function PaystackCallbackPage() {
  return (
    <AppProviders>
      <CallbackContent />
    </AppProviders>
  );
}
