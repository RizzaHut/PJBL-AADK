import "@/styles/dashboard/base.css";
import "@/styles/dashboard/moderator.css";
import "@/styles/dashboard/profil.css";
import "@/styles/dashboard/overlay.css";

/**
 * Layout bersama dashboard admin, moderator, dan profil.
 * Route group (dashboard) tidak ikut Navbar/Footer situs utama. Gaya dashboard
 * di-scope ke `.aadk-dash` sehingga tidak bocor ke halaman publik.
 */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
}
