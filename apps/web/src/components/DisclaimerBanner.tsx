"use client";

import { DISCLAIMERS } from "@rc/shared";

interface Props {
  variant?: "intermediary" | "agreement" | "payment" | "mobilepay";
  className?: string;
}

export function DisclaimerBanner({ variant = "intermediary", className = "" }: Props) {
  const copy =
    variant === "agreement"
      ? DISCLAIMERS.agreementBanner
      : variant === "payment"
      ? DISCLAIMERS.paymentBanner
      : variant === "mobilepay"
      ? DISCLAIMERS.mobilePayBusinessWarning
      : DISCLAIMERS.intermediaryShort;

  const tone =
    variant === "mobilepay"
      ? "border-amber-300 bg-amber-50 text-amber-950"
      : "border-slate-300 bg-slate-100 text-slate-800";

  return (
    <div
      role="note"
      className={"rounded-lg border px-4 py-3 text-sm leading-relaxed " + tone + " " + className}
    >
      <span className="font-semibold">Vigtigt: </span>
      {copy}
    </div>
  );
}
