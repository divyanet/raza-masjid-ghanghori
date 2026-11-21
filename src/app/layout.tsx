import type { Metadata } from "next";
import Header from "../components/Header";
import { StoreProvider } from "../lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "Raza Masjid Ghanghori",
  description: "Raza Masjid Ghanghori — village mosque. Namaz timings, announcements, and open chanda / kharcha hisaab for everyone.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <Header />
          <main>
            <div className="container">{children}</div>
          </main>
          <footer className="footer">
            <div className="container">Raza Masjid Ghanghori — {new Date().getFullYear()}</div>
          </footer>
        </StoreProvider>
      </body>
    </html>
  );
}
