import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "gajiin",
  description:
    "Catat hasil kerja per pcs, verifikasi QC, dan bayar payroll tepat waktu — front end gajiin.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body className={`${inter.className} bg-bg text-text font-body antialiased`}>
        {children}
      </body>
    </html>
  );
}
