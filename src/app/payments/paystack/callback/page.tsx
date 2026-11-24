import type { Metadata } from "next";
import { Suspense } from "react";

import { PaystackCallbackPage } from "@/src/features/payments/PaystackCallbackPage";

export const metadata: Metadata = {
  title: "Confirming payment | M-Hospital",
  description: "Securely confirm your M-Hospital Paystack payment.",
};

export default function PaystackCallbackRoute() {
  return (
    <Suspense fallback={null}>
      <PaystackCallbackPage />
    </Suspense>
  );
}
