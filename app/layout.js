import "./globals.css";

export const metadata = {
  title: "SolScanDEX — Solana Token Screener",
  description: "Real-time Solana DEX token screener with watchlist, volume growth tracking, and live data from DexScreener.",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
