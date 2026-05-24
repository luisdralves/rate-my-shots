import type { Metadata } from "next";
import { Courier_Prime, Space_Grotesk } from "next/font/google";
import { Nav } from "@/components/nav";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const courierPrime = Courier_Prime({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Rate My Shots",
  description: "A public Elo tournament for photography",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${courierPrime.variable} dark antialiased`}
      data-theme="dark"
    >
      <body className="bg-background text-foreground min-h-dvh flex flex-col font-sans">
        <Nav />
        {children}
      </body>
    </html>
  );
}
