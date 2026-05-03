import Link from "next/link";

const links = [
  { href: "/", label: "Vote" },
  { href: "/stats", label: "Stats" },
  { href: "/lenses", label: "Lenses" },
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
] as const;

export function Nav() {
  return (
    <nav className="flex items-center gap-6 px-6 py-3 border-b border-separator">
      <span className="font-bold text-lg tracking-tight">Rate My Shots</span>
      <div className="flex items-center gap-4">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="text-sm link">
            {link.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
