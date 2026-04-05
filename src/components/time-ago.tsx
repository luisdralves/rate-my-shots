"use client";

import TimeAgoLib from "javascript-time-ago";
import en from "javascript-time-ago/locale/en";
import { useEffect, useState } from "react";

TimeAgoLib.addDefaultLocale(en);
const timeAgo = new TimeAgoLib("en");

export function TimeAgo({ date }: { date: string }) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    const d = new Date(date);
    setText(timeAgo.format(d));
    const interval = setInterval(() => setText(timeAgo.format(d)), 30_000);
    return () => clearInterval(interval);
  }, [date]);

  return (
    <time
      dateTime={date}
      title={new Date(date).toLocaleString()}
      className="text-xs text-muted"
    >
      {text ?? new Date(date).toLocaleDateString()}
    </time>
  );
}
