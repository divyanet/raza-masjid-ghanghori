import type { Metadata } from "next";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { StoreProvider } from "../lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "Noori Masjid Ghanghori",
  description: "Noori Masjid Ghanghori — village mosque. Namaz timings, announcements, and open chanda / kharcha hisaab for everyone.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: "/favicon.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..700&family=Inter:wght@400;500;600;700&family=Amiri:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <StoreProvider>
          <Header />
          <main>
            <div className="container">{children}</div>
          </main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
