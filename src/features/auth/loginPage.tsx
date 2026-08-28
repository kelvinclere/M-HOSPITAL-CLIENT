"use client";

import { useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { EmailOutlined, KeyOutlined, Visibility, VisibilityOff } from "@mui/icons-material";
import { Alert, Box, Button, IconButton, InputAdornment, Stack, TextField, Typography } from "@mui/material";
import { useAuth } from "@/src/features/auth/AuthContext";
import type { TwoFactorChallenge } from "@/src/types/auth";

type LoginPageProps = {
  onRegisterClick: () => void;
};

const OTP_LENGTH = 6;
const emptyOtp = () => Array<string>(OTP_LENGTH).fill("");
const authFieldSx = {
  "& .MuiInputBase-input": {
    bgcolor: "transparent !important",
  },
  "& input:-webkit-autofill, & input:-webkit-autofill:hover, & input:-webkit-autofill:focus": {
    WebkitTextFillColor: "#14213D",
    WebkitBoxShadow: "0 0 0 1000px #FFFFFF inset",
    caretColor: "#14213D",
  },
  "& .MuiInputLabel-root": {
    color: "text.secondary",
    fontWeight: 600,
  },
  "& .MuiInputLabel-root.Mui-focused": {
    color: "primary.main",
  },
  "& .MuiOutlinedInput-root": {
    borderRadius: 2.25,
    bgcolor: "transparent",
    transition: "box-shadow 160ms ease, border-color 160ms ease",
    "& fieldset": { borderColor: "rgba(20,33,61,0.18)" },
    "&:hover fieldset": { borderColor: "rgba(17,94,89,0.55)" },
    "&.Mui-focused": {
      boxShadow: "0 0 0 3px rgba(17,94,89,0.10)",
    },
    "&.Mui-focused fieldset": { borderColor: "primary.main", borderWidth: 1.5 },
  },
};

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
        <Stack spacing={2}>
          {error ? <Alert severity="error">{error}</Alert> : null}
          {resendMessage ? <Alert severity="success">{resendMessage}</Alert> : null}

          <Alert severity="info">
            Enter the 6-digit OTP sent to {challenge.masked_email ?? "your registered email address"}. {expiryText}
          </Alert>

          <Box
            role="group"
            aria-label="One-time password"
            onPaste={handleOtpPaste}
            sx={{ display: "flex", justifyContent: "center", gap: { xs: 0.75, sm: 1.25 } }}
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
                  ...authFieldSx,
                  width: { xs: 43, sm: 54 },
                  "& input": {
                    p: { xs: "12px 0", sm: "14px 0" },
                    textAlign: "center",
                    fontSize: { xs: "1.25rem", sm: "1.5rem" },
                    fontWeight: 800,
                  },
                }}
              />
            ))}
          </Box>

          {challenge.development_otp ? (
            <Typography variant="caption" sx={{ color: "text.secondary", textAlign: "center" }}>
              Development mode: the OTP has been filled in automatically.
            </Typography>
          ) : null}

          <Button type="submit" variant="contained" size="large" disabled={loading || otpDigits.some((digit) => !digit)}>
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
      <Stack spacing={2.35}>
        {error ? <Alert severity="error">{error}</Alert> : null}

        <TextField
          fullWidth
          required
          name="email"
          label="Email address"
          type="email"
          size="medium"
          sx={authFieldSx}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <EmailOutlined fontSize="small" sx={{ color: "primary.main" }} />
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
          size="medium"
          sx={authFieldSx}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <KeyOutlined fontSize="small" sx={{ color: "primary.main" }} />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton aria-label={showPassword ? "Hide password" : "Show password"} edge="end" onClick={() => setShowPassword((current) => !current)}>
                    {showPassword ? <VisibilityOff fontSize="small" sx={{ color: "primary.main" }} /> : <Visibility fontSize="small" sx={{ color: "primary.main" }} />}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={loading}
          sx={{
            minHeight: 52,
            borderRadius: 2.25,
            boxShadow: "0 12px 24px rgba(17,94,89,0.2)",
            "&:hover": {
              boxShadow: "0 14px 28px rgba(17,94,89,0.26)",
              transform: "translateY(-1px)",
            },
            transition: "transform 160ms ease, box-shadow 160ms ease",
          }}
        >
          {loading ? "Signing in..." : "Sign in"}
        </Button>
        <Typography variant="body2" sx={{ color: "text.primary", textAlign: "center" }}>
          Don&apos;t have an account?{" "}
          <Button variant="text" onClick={onRegisterClick} sx={{ minHeight: 0, p: 0, verticalAlign: "baseline", fontSize: "inherit", fontWeight: 800 }}>
            Register
          </Button>
        </Typography>
      </Stack>
    </Box>
  );
}

function otpDigitsFromChallenge(challenge: TwoFactorChallenge) {
  const digits = challenge.development_otp?.replace(/\D/g, "").slice(0, OTP_LENGTH).split("") ?? [];
  return [...digits, ...emptyOtp()].slice(0, OTP_LENGTH);
}
