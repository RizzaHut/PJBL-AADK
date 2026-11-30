import { Tiny5, Outfit } from "next/font/google";
import HeroCarousel from "@/components/home/HeroCarousel";
import ConsoleCarousel from "@/components/home/ConsoleCarousel";
import WebFeatures from "@/components/home/WebFeatures";
import HomeFaq from "@/components/home/HomeFaq";
import Footer from "@/components/layout/Footer";

const tiny5 = Tiny5({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-tiny5",
});

const outfit = Outfit({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-outfit",
});

export default function HomePage() {
  return (
    <main
      className={`min-h-screen w-full bg-white text-black ${tiny5.variable} ${outfit.variable} font-['Outfit',sans-serif]`}
    >
      <HeroCarousel />
      <ConsoleCarousel />
      <WebFeatures />
      <HomeFaq />
      <Footer />
    </main>
  );
}
