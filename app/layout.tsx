import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Agent Memory | AI that actually remembers you",
  description:
    "An interactive demo showing how AI agents can build and use persistent memory graphs — a real production AI challenge made tangible.",
  openGraph: {
    title: "Agent Memory Demo",
    description: "An AI that actually remembers you",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-50 antialiased">
        {children}
      </body>
    </html>
  );
}
