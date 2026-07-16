"use client";

import { useState } from "react";
import { EmailOutlined, KeyOutlined, Visibility, VisibilityOff } from "@mui/icons-material";
import { Alert, Box, Button, IconButton, InputAdornment, Stack, TextField, Typography } from "@mui/material";
import { useAuth } from "@/src/features/auth/AuthContext";
import type { TwoFactorChallenge } from "@/src/types/auth";

type LoginPageProps = {
  onRegisterClick: () => void;
};

export function LoginPage({ onRegisterClick }: LoginPageProps) {
  const { clearError, error, login, resendOtp, verifyOtp } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [challenge, setChallenge] = useState<TwoFactorChallenge | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const expiresAt = challenge?.expires_at ? new Date(challenge.expires_at) : null;
  const expiryText = expiresAt && !Number.isNaN(expiresAt.getTime())
    ? `This code expires at ${expiresAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`
    : "This code expires soon.";

  async function handleLogin(formData: FormData) {
    setLoading(true);

    try {
      const response = await login({
        email: String(formData.get("email") ?? ""),
        password: String(formData.get("password") ?? ""),
      });
      if ("challenge_id" in response) {
        setChallenge(response);
        setResendMessage(null);
      }
    } catch {
      // AuthContext owns API error formatting.
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(formData: FormData) {
    if (!challenge) return;

    setLoading(true);
    setResendMessage(null);

    try {
      await verifyOtp({
        challenge_id: challenge.challenge_id,
        otp: String(formData.get("otp") ?? "").replace(/\D/g, "").slice(0, 6),
      });
    } catch {
      // AuthContext owns API error formatting.
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    if (!challenge) return;

    setResending(true);
    setResendMessage(null);

    try {
      const nextChallenge = await resendOtp({ challenge_id: challenge.challenge_id });
      setChallenge(nextChallenge);
      setResendMessage("A new OTP has been sent.");
    } catch {
      // AuthContext owns API error formatting.
    } finally {
      setResending(false);
    }
  }

  if (challenge) {
    return (
      <Box component="form" action={handleVerifyOtp}>
        <Stack spacing={2}>
          {error ? <Alert severity="error">{error}</Alert> : null}
          {resendMessage ? <Alert severity="success">{resendMessage}</Alert> : null}

          <Alert severity="info">
            Enter the 6-digit OTP sent to your registered email address. {expiryText}
          </Alert>

          <TextField
            fullWidth
            required
            name="otp"
            label="One-time password"
            type="text"
            size="small"
            inputProps={{ inputMode: "numeric", maxLength: 6, pattern: "[0-9]{6}" }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <KeyOutlined fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />

          <Button type="submit" variant="contained" size="large" disabled={loading}>
            {loading ? "Verifying..." : "Verify OTP"}
          </Button>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between", alignItems: "center" }}>
            <Button type="button" variant="text" disabled={resending} onClick={handleResendOtp}>
              {resending ? "Sending..." : "Resend OTP"}
            </Button>
            <Button
              type="button"
              variant="text"
              onClick={() => {
                setChallenge(null);
                setResendMessage(null);
                clearError();
              }}
            >
              Use different credentials
            </Button>
          </Stack>
        </Stack>
      </Box>
    );
  }

  return (
    <Box component="form" action={handleLogin}>
      <Stack spacing={2}>
        {error ? <Alert severity="error">{error}</Alert> : null}

        <TextField
          fullWidth
          required
          name="email"
          label="Email address"
          type="email"
          size="small"
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <EmailOutlined fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        <TextField
          fullWidth
          required
          name="password"
          label="Password"
          type={showPassword ? "text" : "password"}
          size="small"
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <KeyOutlined fontSize="small" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton aria-label={showPassword ? "Hide password" : "Show password"} edge="end" onClick={() => setShowPassword((current) => !current)}>
                    {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
        <Button type="submit" variant="contained" size="large" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </Button>
        <Typography variant="body2" sx={{ color: "text.primary", textAlign: "center" }}>
          dont have an account?{" "}
          <Button variant="text" onClick={onRegisterClick} sx={{ minHeight: 0, p: 0, verticalAlign: "baseline", fontSize: "inherit", fontWeight: 800 }}>
            register here
          </Button>
        </Typography>
      </Stack>
    </Box>
  );
}
