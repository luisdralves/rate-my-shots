"use client";

import { useEffect, useState } from "react";
import { PendingMatchesInner } from "./inner";

export function PendingMatches() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  return <PendingMatchesInner />;
}
