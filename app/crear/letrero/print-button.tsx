"use client";

import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/track";

export function PrintButton({ saved }: { saved: boolean }) {
  return (
    <Button
      onClick={() => {
        trackEvent("Sign printed", { cuenta: saved });
        window.print();
      }}
    >
      <Printer />
      Imprimir o guardar PDF
    </Button>
  );
}
