import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Lucrativa 3D: precificação de impressão 3D", template: "%s · Lucrativa 3D" },
  description: "Calcule o preço certo das suas impressões 3D: filamento, energia, máquina, mão de obra e taxas de marketplace.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
