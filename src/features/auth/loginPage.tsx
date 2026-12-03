"use client";

import { useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import { Alert, Box, Button, CircularProgress, Divider, IconButton, InputAdornment, Stack, TextField, Typography } from "@mui/material";
import { useAuth } from "@/src/features/auth/AuthContext";
import { tokens } from "@/src/theme/appTheme";
import type { TwoFactorChallenge } from "@/src/types/auth";

type LoginPageProps = {
  onRegisterClick: () => void;
};

const OTP_LENGTH = 6;
const emptyOtp = () => Array<string>(OTP_LENGTH).fill("");

function FieldLabel({ htmlFor, children }: { htmlFor: string; children: string }) {
  return (
    <Typography component="label" htmlFor={htmlFor} sx={{ display: "block", mb: 0.75, fontSize: 14, fontWeight: 500, color: "text.primary" }}>
      {children}
    </Typography>
  );
}

export function LoginPage({ onRegisterClick }: LoginPageProps) {
  const { clearError, error, login, resendOtp, verifyOtp } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [challenge, setChallenge] = useState<TwoFactorChallenge | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [otpDigits, setOtpDigits] = useState<string[]>(emptyOtp);
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);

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
        setOtpDigits(otpDigitsFromChallenge(response));
        setResendMessage(null);
      }
    } catch {
      // AuthContext owns API error formatting.
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    if (!challenge) return;

    setLoading(true);
    setResendMessage(null);

    try {
      await verifyOtp({
        challenge_id: challenge.challenge_id,
        otp: otpDigits.join(""),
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
      setOtpDigits(otpDigitsFromChallenge(nextChallenge));
      setResendMessage("A new OTP has been sent.");
    } catch {
      // AuthContext owns API error formatting.
    } finally {
      setResending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void handleLogin(new FormData(event.currentTarget));
  }

  function handleOtpSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void handleVerifyOtp();
  }

  function setOtpFrom(index: number, value: string) {
    const digits = value.replace(/\D/g, "").slice(0, OTP_LENGTH - index).split("");

    setOtpDigits((current) => {
      const next = [...current];
      if (digits.length === 0) {
        next[index] = "";
      } else {
        digits.forEach((digit, offset) => {
          next[index + offset] = digit;
        });
      }
      return next;
    });

    if (digits.length > 0) {
      otpInputRefs.current[Math.min(index + digits.length, OTP_LENGTH - 1)]?.focus();
    }
  }

  function handleOtpKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(event: ClipboardEvent<HTMLDivElement>) {
    const pastedOtp = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pastedOtp) return;

    event.preventDefault();
    setOtpDigits([...pastedOtp.split(""), ...emptyOtp()].slice(0, OTP_LENGTH));
    otpInputRefs.current[Math.min(pastedOtp.length, OTP_LENGTH) - 1]?.focus();
  }

  if (challenge) {
    return (
      <Box component="form" onSubmit={handleOtpSubmit}>
        <Stack spacing={2.5}>
          <Box>
            <Typography variant="h5">Check your email</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Enter the 6-digit code sent to{" "}
              <Box component="span" sx={{ color: "text.primary", fontWeight: 500 }}>{challenge.masked_email ?? "your registered email address"}</Box>. {expiryText}
            </Typography>
          </Box>

          {error ? <Alert severity="error">{error}</Alert> : null}
          {resendMessage ? <Alert severity="success">{resendMessage}</Alert> : null}

          <Box
            role="group"
            aria-label="One-time password"
            onPaste={handleOtpPaste}
            sx={{ display: "flex", justifyContent: "space-between", gap: { xs: 0.75, sm: 1 } }}
          >
            {otpDigits.map((digit, index) => (
              <TextField
                key={index}
                required
                value={digit}
                type="text"
                inputRef={(element) => {
                  otpInputRefs.current[index] = element;
                }}
                onFocus={(event) => event.currentTarget.select()}
                onChange={(event) => setOtpFrom(index, event.target.value)}
                onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => handleOtpKeyDown(index, event)}
                slotProps={{
                  htmlInput: {
                    "aria-label": `OTP digit ${index + 1}`,
                    autoComplete: index === 0 ? "one-time-code" : "off",
                    inputMode: "numeric",
                    maxLength: 1,
                    pattern: "[0-9]",
                  },
                }}
                sx={{
                  flex: 1,
                  maxWidth: 56,
                  "& .MuiOutlinedInput-root": { height: { xs: 48, sm: 56 } },
                  "& input": { p: 0, textAlign: "center", fontSize: { xs: "1.25rem", sm: "1.5rem" }, fontWeight: 600 },
                }}
              />
            ))}
          </Box>

          {challenge.development_otp ? (
            <Typography variant="caption" color="text.secondary">
              Development mode: the code has been filled in automatically.
            </Typography>
          ) : null}

          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={loading || otpDigits.some((digit) => !digit)}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            {loading ? "Verifying…" : "Verify and continue"}
          </Button>

          <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "center" }}>
            <Button type="button" size="small" disabled={resending} onClick={handleResendOtp}>
              {resending ? "Sending…" : "Resend code"}
            </Button>
            <Button
              type="button"
              size="small"
              color="inherit"
              onClick={() => {
                setChallenge(null);
                setOtpDigits(emptyOtp());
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
    <Box component="form" onSubmit={handleSubmit}>
      <Stack spacing={2.25}>
        {error ? <Alert severity="error">{error}</Alert> : null}

        <Box>
          <FieldLabel htmlFor="login-email">Email</FieldLabel>
          <TextField
            id="login-email"
            fullWidth
            required
            name="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
          />
        </Box>
        <Box>
          <FieldLabel htmlFor="login-password">Password</FieldLabel>
          <TextField
            id="login-password"
            fullWidth
            required
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            autoComplete="current-password"
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" aria-label={showPassword ? "Hide password" : "Show password"} edge="end" onClick={() => setShowPassword((current) => !current)}>
                      {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>
        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : undefined}
          sx={{ mt: 0.5 }}
        >
          {loading ? "Signing in…" : "Sign in"}
        </Button>

        <Divider sx={{ "&::before, &::after": { borderColor: tokens.border } }}>
          <Typography variant="caption" color="text.secondary">New to Teladoc?</Typography>
        </Divider>

        <Button type="button" variant="outlined" size="large" fullWidth onClick={onRegisterClick}>
          Create an account
        </Button>
      </Stack>
    </Box>
  );
}

function otpDigitsFromChallenge(challenge: TwoFactorChallenge) {
  const digits = challenge.development_otp?.replace(/\D/g, "").slice(0, OTP_LENGTH).split("") ?? [];
  return [...digits, ...emptyOtp()].slice(0, OTP_LENGTH);
}
