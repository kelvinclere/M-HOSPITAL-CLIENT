"use client";

import { useState } from "react";
import NextLink from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { BrandLogo } from "@/src/components/BrandLogo";
import { Button } from "@/src/components/ui/button";
import { LoginPage } from "@/src/features/auth/loginPage";
import { RegisterPage } from "@/src/features/auth/registerPage";
import { cn } from "@/src/lib/utils";

type AuthPanelProps = {
  initialMode?: "login" | "register";
  onModeChange?: (mode: "login" | "register") => void;
};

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

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-4 sm:px-6 md:px-8">
        <NextLink href="/" aria-label="Home" className="flex">
          <BrandLogo width={124} priority />
        </NextLink>
        <Button asChild variant="ghost" className="text-muted-foreground">
          <NextLink href="/">
            <ArrowLeft />
            Back to home
          </NextLink>
        </Button>
      </div>

      <div className="flex flex-1 justify-center px-4 py-6 sm:items-center sm:py-10">
        <div
          className={cn(
            "w-full rounded-2xl border bg-card p-6 shadow-[0_1px_3px_rgba(16,24,40,0.05),0_12px_24px_-12px_rgba(16,24,40,0.08)] sm:p-8",
            isLogin ? "max-w-[420px]" : "max-w-[560px]",
          )}
        >
          <div className="mb-6">
            <h1 className="text-2xl font-semibold">{isLogin ? "Welcome back" : "Create your account"}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {isLogin
                ? "Sign in to your secure care workspace."
                : "Join as a client or a healthcare professional. Your information stays private."}
            </p>
          </div>

          {isLogin ? (
            <LoginPage onRegisterClick={() => changeMode("register")} />
          ) : (
            <RegisterPage onLoginClick={() => changeMode("login")} />
          )}
        </div>
      </div>

      <p className="flex items-center justify-center gap-1.5 pb-6 text-xs text-muted-foreground">
        <Lock className="size-3.5" />
        Encrypted and private · © {new Date().getFullYear()} Teladoc
      </p>
    </div>
  );
}
