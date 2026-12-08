import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OurWeding - Undangan Pernikahan Digital",
  description: "Buat dan bagikan undangan pernikahan digital dengan mudah.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
