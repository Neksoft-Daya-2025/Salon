import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SessionProviderWrapper from "@/components/providers/SessionProviderWrapper";
import { SettingsProvider } from "@/components/providers/SettingsProvider";
import connectDB from "@/lib/mongodb";
import Settings from "@/models/Settings";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  try {
    await connectDB();
    const settings = await Settings.findOne().select('title storeName').lean();
    const title = settings?.title || settings?.storeName || 'SalonNext';
    return {
      title,
      description: "Advanced Salon Management System",
    };
  } catch {
    return {
      title: "SalonNext",
      description: "Advanced Salon Management System",
    };
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <SessionProviderWrapper>
          <SettingsProvider>
            {children}
          </SettingsProvider>
        </SessionProviderWrapper>
      </body>
    </html>
  );
}
