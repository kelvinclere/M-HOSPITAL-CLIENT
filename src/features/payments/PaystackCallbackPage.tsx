"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, CircleAlert, LoaderCircle, ShieldCheck } from "lucide-react";

import { BrandLogo } from "@/src/components/BrandLogo";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent } from "@/src/components/ui/card";
import { AuthProvider, useAuth } from "@/src/features/auth/AuthContext";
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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3f7f6] px-4 py-12">
      <div className="absolute -left-32 -top-32 size-96 rounded-full bg-teal-200/35 blur-3xl" />
      <div className="absolute -bottom-40 -right-28 size-96 rounded-full bg-amber-200/40 blur-3xl" />
      <Card className="relative w-full max-w-lg overflow-hidden border-slate-200/80 bg-white shadow-2xl shadow-slate-900/10">
        <div className="h-1.5 bg-gradient-to-r from-[#0BA4DB] via-teal-500 to-emerald-400" />
        <CardContent className="flex flex-col items-center px-6 pb-2 pt-2 text-center sm:px-10">
          <div className="mb-8 rounded-lg bg-white px-3 py-1.5 ring-1 ring-slate-200"><BrandLogo width={148} priority /></div>
          <div className={`flex size-20 items-center justify-center rounded-3xl ${success ? "bg-emerald-50 text-emerald-600" : failed ? "bg-red-50 text-red-600" : "bg-sky-50 text-sky-600"}`}>
            {success ? <CheckCircle2 className="size-10" /> : failed ? <CircleAlert className="size-10" /> : <LoaderCircle className="size-10 animate-spin" />}
          </div>
          <p className="mt-7 text-xs font-black uppercase tracking-[0.18em] text-teal-700">Paystack payment</p>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
            {success ? "Payment confirmed" : failed ? "Payment needs attention" : "Verifying payment"}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-7 text-slate-500">{message}</p>
          {reference ? <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-500">Reference: {reference}</p> : null}
          <div className="mt-7 flex w-full items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-teal-700" />
            <p className="text-xs leading-5 text-slate-500">Your request is only marked paid after the backend confirms the reference, amount, currency, and successful status with Paystack.</p>
          </div>
          <Button className="mt-7 w-full" size="lg" onClick={() => router.push("/")} disabled={!success && !failed}>
            {success ? "Return to dashboard" : failed ? "Return and try again" : "Please wait…"}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

export function PaystackCallbackPage() {
  return <AuthProvider><CallbackContent /></AuthProvider>;
}
