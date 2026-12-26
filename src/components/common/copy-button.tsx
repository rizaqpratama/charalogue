"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyButton({ text, label = "Copy", iconOnly, disabled, ...props }: {
  text: string; label?: string; iconOnly?: boolean; disabled?: boolean;
} & Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Your browser blocked copying. Select the text and copy it instead.");
    }
  };
  return (
    <Button {...props} disabled={disabled} aria-label={copied ? "Copied" : label} onClick={() => void copy()}>
      {copied ? <CheckIcon /> : <CopyIcon />}{!iconOnly && (copied ? "Copied" : label)}
    </Button>
  );
}
