"use client";

import { useState } from "react";
import { Copy } from "lucide-react";

export function CopyEmail({ email }: { email: string }) {
  const [message, setMessage] = useState("");

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      setMessage("Email address copied.");
    } catch {
      setMessage("Select the email address above to copy it.");
    }
  }

  return (
    <div className="mt-2">
      <button type="button" onClick={copyEmail} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
        <Copy aria-hidden="true" className="size-4" /> Copy email
      </button>
      <p role="status" className="min-h-5 text-sm text-blue-100">{message}</p>
    </div>
  );
}
