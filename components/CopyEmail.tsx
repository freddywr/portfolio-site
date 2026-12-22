"use client";

import { useEffect, useRef, useState } from "react";

type Props = { email: string; label: string; done: string; className?: string; ink?: boolean };

/** Copies the address instead of opening a mail app (Fred: no mailto links anywhere), and says so for 1.8s. */
export function CopyEmail({ email, label, done, className, ink }: Props) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    const copied = await navigator.clipboard.writeText(email).then(
      () => true,
      () => false,
    );
    setStatus(copied ? "copied" : "failed");
    clearTimeout(timer.current);
    // If the browser refuses to copy, show the address for longer so it can be selected by hand.
    timer.current = window.setTimeout(() => setStatus("idle"), copied ? 1800 : 8000);
  };

  return (
    <>
      <button type="button" className={className} onClick={copy} data-ink={ink || undefined} aria-label={`${label}: copy ${email} to clipboard`}>
        {status === "copied" ? done : status === "failed" ? email : label}
      </button>
      <span className="sr" role="status">
        {status === "copied" && `${email} copied to clipboard`}
        {status === "failed" && `Copying didn't work. The address is ${email}`}
      </span>
    </>
  );
}
