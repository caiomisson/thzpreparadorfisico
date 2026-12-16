import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "THZ - Preparador Físico",
    short_name: "THZ",
    description: "Musculação, Corrida e Mobilidade com a THZ.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f5f6",
    theme_color: "#b8f200",
    lang: "pt-BR",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
