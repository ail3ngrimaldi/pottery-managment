import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "kirkira · cerámica",
    short_name: "kirkira",
    description: "Turnos y cuotas del taller",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f1ec",
    theme_color: "#161616",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
