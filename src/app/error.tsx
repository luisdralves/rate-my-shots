"use client";

import { Button } from "@heroui/react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="text-sm text-muted max-w-md">
        {error.message || "An unexpected error occurred."}
      </p>
      <Button variant="primary" onPress={reset}>
        Try again
      </Button>
    </div>
  );
}
