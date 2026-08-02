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
        className={`${geistSans.variable} ${geistMono.variable} antialiased flex min-h-screen flex-col bg-zinc-950`}
      >
        {children}
        <footer className="mt-auto border-t border-zinc-900 px-4 py-5 text-center text-xs text-zinc-600">
          Made with 🤍 and 🤖 by{" "}
          <a
            href="https://leopold.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="text-zinc-500 transition-colors hover:text-zinc-300"
          >
            Léopold
          </a>
        </footer>
      </body>
    </html>
  );
}
