"use client";

import { Button, Drawer, useOverlayState } from "@heroui/react";
import Link from "next/link";

const links = [
  { href: "/", label: "Vote" },
  { href: "/stats", label: "Stats" },
  { href: "/lenses", label: "Lenses" },
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
] as const;

function HamburgerIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      role="img"
      aria-label="Menu"
    >
      <title>Menu</title>
      <path
        d="M4 7h16M4 12h16M4 17h16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Nav() {
  return (
    <nav className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-separator">
      <Link
        href="/"
        className="font-bold text-base sm:text-lg tracking-tight text-foreground"
      >
        Rate My Shots
      </Link>

      {/* Desktop links */}
      <div className="hidden sm:flex items-center gap-4">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="text-sm link">
            {link.label}
          </Link>
        ))}
      </div>

      {/* Mobile hamburger */}
      <MobileMenu />
    </nav>
  );
}

function MobileMenu() {
  const state = useOverlayState();

  return (
    <div className="sm:hidden">
      <Button
        isIconOnly
        variant="tertiary"
        aria-label="Open menu"
        onPress={state.open}
      >
        <HamburgerIcon />
      </Button>
      <Drawer.Backdrop isOpen={state.isOpen} onOpenChange={state.setOpen}>
        <Drawer.Content placement="right">
          <Drawer.Dialog>
            <Drawer.CloseTrigger />
            <Drawer.Header>
              <Drawer.Heading>Menu</Drawer.Heading>
            </Drawer.Header>
            <Drawer.Body>
              <nav className="flex flex-col gap-1">
                {links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={state.close}
                    className="flex items-center rounded-xl px-3 py-3 text-base text-foreground transition-colors hover:bg-default"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </div>
  );
}
