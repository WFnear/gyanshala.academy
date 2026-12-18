import type { Metadata } from "next";
import Image from "next/image";
import { FadeInUp } from "@/components/ScrollReveal";
import BlogClient from "@/components/BlogClient";

export const metadata: Metadata = {
  title: "Blog | Gyanshala Foreign Language Academy Jaipur",
  description:
    "Read articles, German language learning guides, study in Germany updates, and Ausbildung insights from Gyanshala Foreign Language Academy in Jaipur.",
  alternates: {
    canonical: "https://gyanshala.in/blog",
  },
  openGraph: {
    title: "Blog | Gyanshala Foreign Language Academy Jaipur",
    description:
      "Articles, guides, and updates from Gyanshala Foreign Language Academy Jaipur.",
    url: "https://gyanshala.in/blog",
  },
};

export default function BlogPage() {
  return (
    <main className="w-full overflow-x-hidden bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans">
      {/* =====================================================================
          HERO SECTION
          ===================================================================== */}
      <section className="relative min-h-[220px] sm:min-h-[260px] md:min-h-[300px] lg:min-h-[340px] flex flex-col items-center justify-center overflow-hidden py-14 sm:py-16 md:py-20 text-white text-center bg-zinc-950">
        <Image
          src="/Hero/hero3.jpg"
          alt="Gyanshala Foreign Language Academy Blog"
          fill
          priority
          className="object-cover object-center z-0 brightness-[0.92]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/45 to-black/65 z-[1]" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex flex-col items-center justify-center text-center">
          <FadeInUp>
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-[72px] font-black text-white tracking-[0.06em] uppercase drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
              BLOG
            </h1>
            <p className="mt-2.5 sm:mt-3 text-sm sm:text-base md:text-lg lg:text-[22px] text-white font-medium italic tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] max-w-3xl mx-auto">
              Articles, Language Guides &amp; Academy Updates
            </p>
          </FadeInUp>
        </div>
      </section>

      <BlogClient />
    </main>
  );
}
