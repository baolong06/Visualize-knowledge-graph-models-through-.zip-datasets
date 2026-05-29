import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NeuroGraph — 3D Knowledge Graph Visualizer",
  description:
    "Upload a ZIP dataset and explore it as an interactive 3D neural network brain graph. Parse CSV, JSON, or triplet data and visualize knowledge relationships.",
  keywords: ["knowledge graph", "3D visualization", "neural network", "data exploration", "NLP"],
  openGraph: {
    title: "NeuroGraph — 3D Knowledge Graph Visualizer",
    description: "Transform your datasets into stunning 3D neural brain graphs",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased">
        <div className="grain-overlay" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
