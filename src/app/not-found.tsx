import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-bold">404</h1>
      <p className="text-muted">This page doesn't exist.</p>
      <Link href="/" className="link text-sm">
        Back to voting
      </Link>
    </div>
  );
}
