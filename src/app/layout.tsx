import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Jost, Libre_Caslon_Text } from "next/font/google";
import "./globals.css";

// Sans geométrica para títulos y números, serif para el logo, monoespaciada para etiquetas
const display = Jost({ variable: "--font-display", subsets: ["latin"] });
const serif = Libre_Caslon_Text({ variable: "--font-serif", subsets: ["latin"], weight: ["400", "700"] });
const mono = IBM_Plex_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "500"] });
const body = Inter({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "kirkira", template: "%s · kirkira" },
  description: "Turnos y cuotas del taller de cerámica Kirkira",
  appleWebApp: { capable: true, title: "kirkira", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#161616",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${display.variable} ${serif.variable} ${mono.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans text-[15px]">{children}</body>
    </html>
  );
}
