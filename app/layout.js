import "./globals.css";

export const metadata = {
  title: "Elixir Natural",
  description: "Elixir Natural",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
