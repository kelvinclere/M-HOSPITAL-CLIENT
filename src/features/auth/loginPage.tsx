"use client";

import { useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { ArrowForward, EmailOutlined, KeyOutlined, MarkEmailReadOutlined, Visibility, VisibilityOff } from "@mui/icons-material";
import { Alert, Box, Button, CircularProgress, IconButton, InputAdornment, Stack, TextField, Typography } from "@mui/material";

const authHeadingFont = "var(--font-heading), var(--font-body), Inter, sans-serif";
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
    WebkitBoxShadow: "0 0 0 1000px #F7F9FA inset",
    caretColor: "#14213D",
  },
  "& .MuiOutlinedInput-root": {
    minHeight: 50,
    borderRadius: 3,
    bgcolor: "#F7F9FA",
    fontSize: 15.5,
    transition: "box-shadow 160ms ease, background-color 160ms ease",
    "& fieldset": { borderColor: "rgba(20,33,61,0.1)" },
    "&:hover fieldset": { borderColor: "rgba(17,94,89,0.45)" },
    "&.Mui-focused": {
      bgcolor: "#FFFFFF",
      boxShadow: "0 0 0 4px rgba(17,94,89,0.1)",
    },
    "&.Mui-focused fieldset": { borderColor: "primary.main", borderWidth: 1.5 },
  },
  "& input::placeholder": { color: "#8A96A6", opacity: 1 },
};

const primaryButtonSx = {
  minHeight: 50,
  borderRadius: 999,
  fontSize: 16,
  background: "linear-gradient(135deg, #1A7A72 0%, #115E59 55%, #0B4642 100%)",
  boxShadow: "0 14px 30px rgba(17,94,89,0.28)",
  transition: "transform 180ms ease, box-shadow 180ms ease",
  "& .MuiButton-endIcon": { transition: "transform 180ms ease" },
  "&:hover": { transform: "translateY(-1px)", boxShadow: "0 18px 36px rgba(17,94,89,0.34)" },
  "&:hover .MuiButton-endIcon": { transform: "translateX(4px)" },
  "&.Mui-disabled": { background: "rgba(17,94,89,0.35)", boxShadow: "none" },
};

function FieldLabel({ htmlFor, children }: { htmlFor: string; children: string }) {
  return (
    <Typography component="label" htmlFor={htmlFor} sx={{ display: "block", mb: 0.85, fontSize: 14, fontWeight: 700, color: "text.primary" }}>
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
          <Stack direction="row" spacing={1.75} sx={{ alignItems: "center", p: 2, borderRadius: 3.5, bgcolor: "rgba(17,94,89,0.06)", border: "1px solid rgba(17,94,89,0.12)" }}>
            <Box sx={{ width: 46, height: 46, flexShrink: 0, display: "grid", placeItems: "center", borderRadius: 3, color: "white", background: "linear-gradient(135deg, #1A7A72, #0B4642)", boxShadow: "0 10px 22px rgba(17,94,89,0.25)" }}>
              <MarkEmailReadOutlined />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontFamily: authHeadingFont, fontWeight: 800, fontSize: "1.05rem" }}>Check your email</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55 }}>
                Enter the 6-digit OTP sent to <Box component="span" sx={{ color: "text.primary", fontWeight: 700 }}>{challenge.masked_email ?? "your registered email address"}</Box>. {expiryText}
              </Typography>
            </Box>
          </Stack>

          {error ? <Alert severity="error" sx={{ borderRadius: 3 }}>{error}</Alert> : null}
          {resendMessage ? <Alert severity="success" sx={{ borderRadius: 3 }}>{resendMessage}</Alert> : null}

          <Box
            role="group"
            aria-label="One-time password"
            onPaste={handleOtpPaste}
            sx={{ display: "flex", justifyContent: "space-between", gap: { xs: 0.75, sm: 1.25 } }}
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
                  flex: 1,
                  maxWidth: 64,
                  "& .MuiOutlinedInput-root": {
                    ...authFieldSx["& .MuiOutlinedInput-root"],
                    minHeight: { xs: 52, sm: 62 },
                    bgcolor: digit ? "#FFFFFF" : "#F7F9FA",
                    "& fieldset": { borderColor: digit ? "rgba(17,94,89,0.45)" : "rgba(20,33,61,0.1)" },
                  },
                  "& input": {
                    p: 0,
                    textAlign: "center",
                    fontFamily: authHeadingFont,
                    fontSize: { xs: "1.35rem", sm: "1.6rem" },
                    fontWeight: 800,
                    color: "primary.main",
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

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={loading || otpDigits.some((digit) => !digit)}
            endIcon={loading ? <CircularProgress size={18} sx={{ color: "white" }} /> : <ArrowForward />}
            sx={primaryButtonSx}
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </Button>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between", alignItems: "center" }}>
            <Button type="button" variant="text" disabled={resending} onClick={handleResendOtp} sx={{ borderRadius: 999, px: 1.5 }}>
              {resending ? "Sending..." : "Resend OTP"}
            </Button>
            <Button
              type="button"
              variant="text"
              color="inherit"
              onClick={() => {
                setChallenge(null);
                setOtpDigits(emptyOtp());
                setResendMessage(null);
                clearError();
              }}
              sx={{ borderRadius: 999, px: 1.5, color: "text.secondary" }}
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
      <Stack spacing={2}>
        {error ? <Alert severity="error" sx={{ borderRadius: 3 }}>{error}</Alert> : null}

        <Box>
          <FieldLabel htmlFor="login-email">Email address</FieldLabel>
          <TextField
            id="login-email"
            fullWidth
            required
            name="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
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
                      {showPassword ? <VisibilityOff fontSize="small" sx={{ color: "text.secondary" }} /> : <Visibility fontSize="small" sx={{ color: "text.secondary" }} />}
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
          disabled={loading}
          endIcon={loading ? <CircularProgress size={18} sx={{ color: "white" }} /> : <ArrowForward />}
          sx={{ ...primaryButtonSx, mt: 0.5 }}
        >
          {loading ? "Signing in..." : "Sign in"}
        </Button>

        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", py: 0 }}>
          <Box sx={{ flex: 1, height: "1px", bgcolor: "rgba(20,33,61,0.08)" }} />
          <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>New to Teladoc?</Typography>
          <Box sx={{ flex: 1, height: "1px", bgcolor: "rgba(20,33,61,0.08)" }} />
        </Stack>

        <Button
          type="button"
          variant="outlined"
          size="large"
          onClick={onRegisterClick}
          sx={{ minHeight: 48, borderRadius: 999, fontSize: 15.5, borderColor: "rgba(17,94,89,0.3)", "&:hover": { borderColor: "primary.main", bgcolor: "rgba(17,94,89,0.04)" } }}
        >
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
