import type { MetadataRoute } from "next";

// PWA manifest: lets students "Add to Home Screen" with the Lectova icon.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lectova",
    short_name: "Lectova",
    description: "Snap the whiteboard. Get clean, exam-ready notes.",
    id: "/library",
    start_url: "/library",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f5f1",
    theme_color: "#f6f5f1",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      // Maskable = extra padding so Android's round/squircle icon masks don't cut the logo.
      { src: "/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
