import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  icons: {
    icon: [
      { url: "/metaforge-logo.png", media: "(prefers-color-scheme: light)" },
      { url: "/metaforge-white-logo.png", media: "(prefers-color-scheme: dark)" },
    ],
    apple: "/metaforge-logo.png",
  },
  title: "MetaForge | Recruitment Intelligence",
  description: "One connected recruitment workspace for requirements, candidate intelligence, submissions, interviews, and placements.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
