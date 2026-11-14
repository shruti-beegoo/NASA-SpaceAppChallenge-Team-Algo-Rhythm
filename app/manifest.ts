import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AstraPulse Astronaut Health Monitor",
    short_name: "AstraPulse",
    description: "Offline-first cardiovascular monitoring for long-duration space missions.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f7f5",
    theme_color: "#07110f",
    orientation: "portrait-primary",
  };
}
