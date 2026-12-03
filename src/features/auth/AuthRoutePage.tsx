"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppProviders } from "@/src/components/AppShell";
import { LoadingState } from "@/src/components/ui-kit";
import { AuthPanel } from "@/src/features/auth/AuthPanel";
import { useAuth } from "@/src/features/auth/AuthContext";

type AuthRoutePageProps = {
  initialMode: "login" | "register";
};

function AuthRouteContent({ initialMode }: AuthRoutePageProps) {
  const router = useRouter();
  const { status } = useAuth();

  useEffect(() => {
    if (status === "authenticated") router.replace("/");
  }, [router, status]);

  if (status === "loading" || status === "authenticated") {
    return <LoadingState fullPage label={status === "authenticated" ? "Taking you to your dashboard…" : "Checking your session…"} />;
  }

  return (
    <AuthPanel
      key={initialMode}
      initialMode={initialMode}
      onModeChange={(mode) => router.push(mode === "login" ? "/login" : "/register")}
    />
  );
}

export function AuthRoutePage(props: AuthRoutePageProps) {
  return (
    <AppProviders>
      <AuthRouteContent {...props} />
    </AppProviders>
  );
}
