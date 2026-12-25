import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kitaab Club", short_name: "Kitaab Club", start_url: "/", display: "standalone",
    background_color: "#F1EFE3", theme_color: "#F1EFE3",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
