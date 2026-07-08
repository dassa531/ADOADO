import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FlickNest — Where Stories Come Alive",
  description: "Premium AI-powered movie streaming platform. Discover, watch, and explore thousands of movies in stunning quality.",
  keywords: ["FlickNest", "streaming", "movies", "premium", "cinema", "watch online"],
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    title: "FlickNest — Where Stories Come Alive",
    description: "Premium AI-powered movie streaming platform",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-deep-space text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}