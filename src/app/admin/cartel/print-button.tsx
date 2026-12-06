"use client";

import { buttonClass } from "@/components/ui";

export function PrintButton() {
  return (
    <button className={buttonClass("primary", "sm")} onClick={() => window.print()}>
      Imprimir
    </button>
  );
}
