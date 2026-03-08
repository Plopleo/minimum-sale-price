import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Vente immobilière : prix minimum rentable",
  description:
    "Calculez le montant minimum pour vendre votre appartement sans perte en France (frais de notaire, crédit, commission d'agence).",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        <footer className="pb-4 text-center text-xs text-zinc-600 sticky bottom-0">
          Made with 🤍 and 🤖 by{" "}
          <a
            href="https://leopold.dev"
            target="_blank"
            className="text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            Léopold
          </a>
      </footer>
      </body>
    </html>
  );
}
