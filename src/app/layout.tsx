import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Jost, Libre_Caslon_Text } from "next/font/google";
import type { CSSProperties } from "react";
import { getBrand } from "@/lib/brand";
import { BrandProvider } from "@/components/brand";
import { CREDITO } from "@/lib/credits";
import "./globals.css";

// Sans geométrica para títulos y números, serif para el logo, monoespaciada para etiquetas
const display = Jost({ variable: "--font-display", subsets: ["latin"] });
const serif = Libre_Caslon_Text({ variable: "--font-serif", subsets: ["latin"], weight: ["400", "700"] });
const mono = IBM_Plex_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "500"] });
const body = Inter({ variable: "--font-body", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const b = await getBrand();
  const short = b.nombre.toLowerCase();
  return {
    title: { default: short, template: `%s · ${short}` },
    description: `Turnos y cuotas de ${b.nombre}`,
    appleWebApp: { capable: true, title: short, statusBarStyle: "default" },
    icons: { icon: b.iconUrl, apple: b.iconUrl },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const b = await getBrand();
  return { themeColor: b.color, width: "device-width", initialScale: 1 };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const brand = await getBrand();
  return (
    <html lang="es-AR" className={`${display.variable} ${serif.variable} ${mono.variable} ${body.variable} h-full antialiased`}>
      <body
        className="min-h-full flex flex-col font-sans text-[15px]"
        style={{ "--charcoal": brand.color, "--on-brand": brand.onColor } as CSSProperties}
      >
        <BrandProvider brand={brand}>{children}</BrandProvider>
        <footer className="app-footer px-4 pb-6 pt-6 text-center text-[11px] text-ink-3 sm:pb-6 print:hidden">
          Creado por{" "}
          <a href="/estudio" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-ink">
            {CREDITO.nombre}
          </a>
        </footer>
      </body>
    </html>
  );
}
