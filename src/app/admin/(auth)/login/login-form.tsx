"use client";

import { Button, Input, Label, TextField } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { humanizeErrorCode, readErrorCode } from "@/lib/error-messages";

export function LoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!res.ok) {
        throw new Error(humanizeErrorCode(await readErrorCode(res)));
      }

      router.replace("/admin");
      router.refresh();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : humanizeErrorCode("internal_error"),
      );
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextField
        name="password"
        type="password"
        onChange={setPassword}
        autoFocus
        isRequired
      >
        <Label>Password</Label>
        <Input placeholder="••••••••" value={password} />
      </TextField>

      {error && <p className="text-danger text-sm">{error}</p>}

      <Button type="submit" variant="primary" isDisabled={submitting}>
        {submitting ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
