import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // App 100% dinámica (pagos y cupos siempre al día): usamos el modelo clásico sin Cache Components.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // La vista "Clases" se unió a "Turnos"
  async redirects() {
    return [
      { source: "/admin/clases", destination: "/admin/turnos", permanent: false },
      { source: "/admin/clases/:slot/:date", destination: "/admin/turnos/:slot/:date", permanent: false },
    ];
  },
  experimental: {
    serverActions: {
      // Comprobantes: las imágenes se comprimen en el navegador; los PDF pueden pesar hasta 3 MB.
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;
