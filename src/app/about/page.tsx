import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="flex flex-col flex-1 max-w-4xl mx-auto w-full px-4 py-12 gap-5 text-sm leading-relaxed">
      <h1 className="text-3xl font-bold mb-4">About</h1>

      <p>
        <strong>Rate My Shots</strong> is a public ELO tournament for my
        photography. Two random photos are shown side by side, and you pick the
        one you prefer. Over time, the photos accumulate ratings based on how
        often they win matchups.
      </p>

      <p>
        The goal is to replace the static star ratings on my personal site with
        crowd-sourced rankings. The top-rated photos here will eventually decide
        the order in which photos appear on{" "}
        <a
          href="https://bate-estacas.xyz"
          target="_blank"
          rel="noopener noreferrer"
          className="link"
        >
          bate-estacas.xyz
        </a>
        .
      </p>

      <p>
        Click a photo to vote for it, or use <kbd className="kbd">A</kbd> /{" "}
        <kbd className="kbd">←</kbd> for the left photo and{" "}
        <kbd className="kbd">D</kbd> / <kbd className="kbd">→</kbd> for the
        right. The next pair loads immediately. Both photos are sized to have
        the same effective area on screen, regardless of aspect ratio, so
        neither side gets an unfair visual advantage. You only get one vote per
        pair.
      </p>

      <p>
        Every vote counts immediately in the{" "}
        <strong>provisional ranking</strong>, which is what you see on the stats
        page. After I review them for abuse, votes also count in the{" "}
        <strong>verified ranking</strong>, which is what feeds my personal site.
      </p>

      <p>
        All photos are pulled from the portfolio album of my{" "}
        <a
          href="https://immich.app"
          target="_blank"
          rel="noopener noreferrer"
          className="link"
        >
          Immich
        </a>{" "}
        instance. They're proxied through this server so the Immich API key
        stays private.
      </p>

      <p>
        Your IP address is stored alongside each vote so I can detect bad
        actors. That's the only personal data collected. No analytics, no
        third-party tracking, no cookies.
      </p>

      <p>
        Built with Next.js, React, TypeScript, Tailwind CSS, HeroUI, SQLite,
        Drizzle ORM, and Bun. Self-hosted in a small Docker container. No
        third-party services. Code is open at{" "}
        <a
          href="https://gitea.bate-estacas.xyz/luis/rate-my-shots"
          target="_blank"
          rel="noopener noreferrer"
          className="link font-mono text-xs"
        >
          gitea.bate-estacas.xyz/luis/rate-my-shots
        </a>
        .
      </p>

      <p>
        Made by{" "}
        <Link href="https://bate-estacas.xyz" className="link">
          luisdralves
        </Link>
        .
      </p>
    </div>
  );
}
