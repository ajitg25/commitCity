"use client";

import { Loader2 } from "lucide-react";
import { useLinkStatus } from "next/link";

interface PendingLinkIconProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Swaps a Link's icon for a spinner while Next.js navigation is pending,
 * preserving button dimensions with zero layout shift.
 */
export function PendingLinkIcon({
  children,
  className = "h-4 w-4 shrink-0 animate-spin",
}: PendingLinkIconProps) {
  const { pending } = useLinkStatus();
  if (pending) {
    return <Loader2 aria-hidden="true" className={className} />;
  }
  return <>{children}</>;
}

/**
 * Swaps a Link's text label while Next.js navigation is pending.
 */
export function PendingLinkLabel({
  idle,
  pendingText,
}: {
  idle: React.ReactNode;
  pendingText: React.ReactNode;
}) {
  const { pending } = useLinkStatus();
  return <>{pending ? pendingText : idle}</>;
}
