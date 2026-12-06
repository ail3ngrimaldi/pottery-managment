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
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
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
