import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/providers";

export const metadata: Metadata = {
  title: {
    default: "StudyPartner — Learn better, together",
    template: "%s · StudyPartner",
  },
  description:
    "StudyPartner connects students and scholars to find study partners, build study groups, schedule sessions, and share learning resources.",
  keywords: ["study partner", "study groups", "collaborative learning", "students", "scholars"],
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#14161f" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
