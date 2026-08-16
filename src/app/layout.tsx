import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lucha Libro Metrics",
  description: "Historias breves y retroalimentación estructurada.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
