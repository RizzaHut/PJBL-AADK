import Image from "next/image";

interface FounderCardProps {
  name: string;
  role: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  accentClassName: string;
  imageFirst?: boolean;
}

export default function FounderCard({
  name,
  role,
  description,
  imageSrc,
  imageAlt,
  accentClassName,
  imageFirst = false,
}: FounderCardProps) {
  return (
    <article
      className={`grid items-center gap-8 sm:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,27rem)] lg:gap-20 ${
        imageFirst ? "lg:grid-cols-[minmax(18rem,27rem)_minmax(0,1fr)]" : ""
      }`}
    >
      <div
        className={`relative mx-auto aspect-514/507 w-full max-w-108 ${
          imageFirst ? "lg:order-first" : "lg:order-last"
        }`}
      >
        <div
          className="absolute inset-0 bg-white"
          style={{
            maskImage: "url('/assets/about-us-image-pixel-effect.svg')",
            WebkitMaskImage: "url('/assets/about-us-image-pixel-effect.svg')",
            maskPosition: "center",
            WebkitMaskPosition: "center",
            maskRepeat: "no-repeat",
            WebkitMaskRepeat: "no-repeat",
            maskSize: "contain",
            WebkitMaskSize: "contain",
          }}
        >
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            sizes="(max-width: 1023px) 80vw, 430px"
            className="object-cover"
          />
        </div>
      </div>

      <div className={imageFirst ? "lg:order-last" : "lg:order-first"}>
        <p
          className={`inline-block px-4 py-1 font-['Tiny5',monospace] text-xl uppercase tracking-[0.22em] text-white sm:text-2xl ${accentClassName}`}
        >
          {name}
        </p>
        <p className="mt-6 max-w-xl text-sm leading-relaxed text-black/85 sm:text-base">
          {description}
        </p>
        <p className="mt-4 font-['Tiny5',monospace] text-sm uppercase tracking-[0.14em] text-black/60">
          {role}
        </p>
      </div>
    </article>
  );
}
