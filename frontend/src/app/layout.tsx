import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Staff Attendance & Timesheet System",
  description: "Next.js + Django REST + Supabase attendance tracker",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}