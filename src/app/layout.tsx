import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Autocontrol · Gestión inteligente para talleres",
  description:
    "Autocontrol organiza clientes, vehículos y órdenes de trabajo para talleres mecánicos.",
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f6f9fd",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${GeistSans.variable} ${GeistMono.variable} h-full bg-background`}>
      <body className="min-h-full font-sans antialiased">{children}</body>
    </html>
  );
}
