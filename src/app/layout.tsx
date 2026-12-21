import type { Metadata } from "next";
import { Inter_Tight } from "next/font/google";
import { Toaster } from "sonner";
import { AuthProvider } from "@/lib/auth";
import SmoothScroll from "@/components/SmoothScroll";
import "./globals.css";

const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter-tight",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "NenyaHome — Verified Homes, Fixed Prices, Pay After Your Stay", template: "%s · NenyaHome" },
  description: "NenyaHome connects families with verified property businesses across Bangladesh. Book apartments, villas, duplexes and cottages at a fixed nightly price — and pay only after your stay is completed.",
  keywords: ["NenyaHome", "property booking Bangladesh", "Dhaka apartment rent", "villa booking", "family home stay", "Sylhet cottage", "Cox's Bazar home"],
  openGraph: {
    title: "NenyaHome — Your Dream · Property · Nest",
    description: "Verified homes, transparent fixed pricing, pay after your stay.",
    type: "website",
    locale: "en_BD",
    siteName: "NenyaHome",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={interTight.variable}>
      <body>
        <AuthProvider>
          {children}
          <SmoothScroll />
          <Toaster
            position="top-center"
            richColors
            closeButton
            toastOptions={{ style: { borderRadius: "20px", fontWeight: 600 } }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
