import { Outfit, JetBrains_Mono, Tiny5 } from "next/font/google";
import "@/styles/dashboard/base.css";
import "@/styles/dashboard/moderator.css";
import "@/styles/dashboard/profil.css";
import "@/styles/dashboard/overlay.css";

const sans = Outfit({ subsets: ["latin"], variable: "--d-font-sans", display: "swap" });
const pixel = Tiny5({ subsets: ["latin"], weight: "400", variable: "--d-font-pixel", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--d-font-mono", display: "swap" });

/**
 * Layout bersama dashboard admin, moderator, dan profil.
 * Route group (dashboard) tidak ikut Navbar/Footer situs utama. Gaya dashboard
 * di-scope ke `.aadk-dash` sehingga tidak bocor ke halaman publik.
 */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${sans.variable} ${pixel.variable} ${mono.variable}`}>{children}</div>;
}
