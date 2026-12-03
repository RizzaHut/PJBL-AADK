import HeroCarousel from "@/components/home/HeroCarousel";
import ConsoleCarousel from "@/components/home/ConsoleCarousel";
import WebFeatures from "@/components/home/WebFeatures";
import HomeFaq from "@/components/home/HomeFaq";
import Footer from "@/components/layout/Footer";

export default function HomePage() {
  return (
    <main className="min-h-screen w-full bg-white font-['Outfit',sans-serif] text-black">
      <HeroCarousel />
      <ConsoleCarousel />
      <WebFeatures />
      <HomeFaq />
      <Footer />
    </main>
  );
}
