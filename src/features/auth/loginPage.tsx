"use client";

import { useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { Notice } from "@/src/components/ui-kit";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { PasswordInput } from "@/src/components/ui/password-input";
import { Spinner } from "@/src/components/ui/spinner";
import { useAuth } from "@/src/features/auth/AuthContext";
import type { TwoFactorChallenge } from "@/src/types/auth";

type LoginPageProps = {
  onRegisterClick: () => void;
};

const OTP_LENGTH = 6;
const emptyOtp = () => Array<string>(OTP_LENGTH).fill("");

export function LoginPage({ onRegisterClick }: LoginPageProps) {
  const { clearError, error, login, resendOtp, verifyOtp } = useAuth();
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
      <form onSubmit={handleOtpSubmit} className="flex flex-col gap-5">
        <div>
          <h2 className="text-lg font-semibold">Check your email</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Enter the 6-digit code sent to{" "}
            <span className="font-medium text-foreground">{challenge.masked_email ?? "your registered email address"}</span>. {expiryText}
          </p>
        </div>

        {error ? <Notice severity="error">{error}</Notice> : null}
        {resendMessage ? <Notice severity="success">{resendMessage}</Notice> : null}

        <div role="group" aria-label="One-time password" onPaste={handleOtpPaste} className="flex justify-between gap-1.5 sm:gap-2">
          {otpDigits.map((digit, index) => (
            <Input
              key={index}
              required
              value={digit}
              type="text"
              ref={(element) => {
                otpInputRefs.current[index] = element;
              }}
              onFocus={(event) => event.currentTarget.select()}
              onChange={(event) => setOtpFrom(index, event.target.value)}
              onKeyDown={(event) => handleOtpKeyDown(index, event)}
              aria-label={`OTP digit ${index + 1}`}
              autoComplete={index === 0 ? "one-time-code" : "off"}
              inputMode="numeric"
              maxLength={1}
              pattern="[0-9]"
              className="h-12 max-w-14 flex-1 p-0 text-center text-xl font-semibold sm:h-14 sm:text-2xl"
            />
          ))}
        </div>

        {challenge.development_otp ? (
          <p className="text-xs text-muted-foreground">Development mode: the code has been filled in automatically.</p>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={loading || otpDigits.some((digit) => !digit)}>
          {loading ? <Spinner /> : null}
          {loading ? "Verifying…" : "Verify and continue"}
        </Button>

        <div className="flex items-center justify-between gap-2">
          <Button type="button" variant="ghost" size="sm" className="text-primary" disabled={resending} onClick={handleResendOtp}>
            {resending ? "Sending…" : "Resend code"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={() => {
              setChallenge(null);
              setOtpDigits(emptyOtp());
              setResendMessage(null);
              clearError();
            }}
          >
            Use different credentials
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error ? <Notice severity="error">{error}</Notice> : null}

      <div className="grid gap-2">
        <Label htmlFor="login-email">Email</Label>
        <Input id="login-email" required name="email" type="email" placeholder="you@example.com" autoComplete="email" className="h-10" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="login-password">Password</Label>
        <PasswordInput
          id="login-password"
          required
          name="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          className="h-10"
        />
      </div>
      <Button type="submit" size="lg" className="mt-1 w-full" disabled={loading}>
        {loading ? <Spinner /> : null}
        {loading ? "Signing in…" : "Sign in"}
      </Button>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        New to Teladoc?
        <span className="h-px flex-1 bg-border" />
      </div>

      <Button type="button" variant="outline" size="lg" className="w-full" onClick={onRegisterClick}>
        Create an account
      </Button>
    </form>
  );
}

function otpDigitsFromChallenge(challenge: TwoFactorChallenge) {
  const digits = challenge.development_otp?.replace(/\D/g, "").slice(0, OTP_LENGTH).split("") ?? [];
  return [...digits, ...emptyOtp()].slice(0, OTP_LENGTH);
}
