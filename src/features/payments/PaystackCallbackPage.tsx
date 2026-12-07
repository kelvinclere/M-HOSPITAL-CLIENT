"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CircleAlert, CircleCheck, Lock } from "lucide-react";
import { BrandLogo } from "@/src/components/BrandLogo";
import { IconBadge } from "@/src/components/ui-kit";
import { Button } from "@/src/components/ui/button";
import { Spinner } from "@/src/components/ui/spinner";
import { useAuth } from "@/src/features/auth/AuthContext";
import { formatApiError, paymentApi } from "@/src/lib/api";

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
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-12">
      <div className="mb-6">
        <BrandLogo width={124} priority />
      </div>
      <div className="flex w-full max-w-[440px] flex-col items-center gap-5 rounded-xl border bg-card p-6 text-center shadow-xs sm:p-8">
        {success ? (
          <IconBadge tone="success" size="xl"><CircleCheck /></IconBadge>
        ) : failed ? (
          <IconBadge tone="danger" size="xl"><CircleAlert /></IconBadge>
        ) : (
          <div className="grid h-12 place-items-center">
            <Spinner className="size-7 text-primary" />
          </div>
        )}
        <div>
          <h1 className="text-2xl font-semibold">
            {success ? "Payment confirmed" : failed ? "Payment needs attention" : "Verifying payment"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{message}</p>
        </div>
        {reference ? (
          <code className="rounded-md border bg-muted px-2.5 py-1 font-mono text-xs break-all text-muted-foreground">Ref: {reference}</code>
        ) : null}
        <Button size="lg" className="w-full" onClick={() => router.push("/")} disabled={!success && !failed}>
          {success ? "Return to dashboard" : failed ? "Return and try again" : "Please wait…"}
        </Button>
        <p className="flex items-start gap-2 text-left text-xs text-muted-foreground">
          <Lock className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
          Your request is only marked paid after we confirm the reference, amount, currency, and status with Paystack.
        </p>
      </div>
    </main>
  );
}

export function PaystackCallbackPage() {
  return (
      <CallbackContent />
  );
}
