import { useTranslations } from "next-intl";
import { Outfit, Tiny5 } from "next/font/google";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import FounderCard from "@/components/about/FounderCard";

const tiny5 = Tiny5({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-tiny5",
});

const outfit = Outfit({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-outfit",
});

export default function AboutPage() {
  const t = useTranslations("about");

  return (
    <main
      className={`${tiny5.variable} ${outfit.variable} min-h-screen overflow-hidden bg-[#eef1ff] font-['Outfit',sans-serif] text-black`}
    >
      <section className="relative pb-16 pt-4 sm:pb-24 sm:pt-6">
        <Navbar floating />
        <div className="mx-auto max-w-6xl px-4 pt-20 sm:px-8 sm:pt-24">
          <p className="font-['Tiny5',monospace] text-4xl uppercase tracking-[0.08em] sm:text-6xl">
            {t("title")}
          </p>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-black/80 sm:text-base">
            {t("intro")}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-20 px-4 pb-24 sm:space-y-28 sm:px-8 lg:space-y-32">
        <FounderCard
          name="Aruna Mahameru"
          role={t("founders.aruna.role")}
          description={t("founders.aruna.description")}
          imageSrc="/assets/about/pfp aruna.png"
          imageAlt="Aruna Mahameru"
          accentClassName="bg-[#0876c9]"
        />
        <FounderCard
          name="Rizza Cetta Ugama"
          role={t("founders.rizza.role")}
          description={t("founders.rizza.description")}
          imageSrc="/assets/about/pfp Rizza.jpg"
          imageAlt="Rizza Ugama Cetta"
          accentClassName="bg-[#91bd7a]"
          imageFirst
        />
      </section>

      <Footer />
    </main>
  );
}
