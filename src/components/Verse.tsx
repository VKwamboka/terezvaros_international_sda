import type { Verse } from "@/content/library";
import { translationNotice } from "@/content/library";
import { formatDay } from "@/lib/dates";

export function VerseFeature({
  verse,
  headingLevel = "h2",
  centered = false,
}: {
  verse: Verse;
  headingLevel?: "h1" | "h2";
  centered?: boolean;
}) {
  const Heading = headingLevel;
  return (
    <figure className={centered ? "mx-auto max-w-5xl text-center" : "max-w-5xl"}>
      <Heading className="kicker kicker-light font-display text-[1.35rem]">
        Verse for {formatDay(verse.date, { year: undefined })}
      </Heading>
      <div aria-hidden="true" className={`gold-rule mt-8 max-w-[10rem] ${centered ? "mx-auto" : ""}`}>
        <span className="size-1.5 rotate-45 bg-gold-500" />
      </div>
      <blockquote className="mt-10">
        <p className="font-display text-[2.3rem] leading-[1.18] font-normal text-white italic sm:text-[3.4rem] lg:text-[4rem]">
          “{verse.text}”
        </p>
      </blockquote>
      <figcaption className={`mt-10 flex flex-col gap-2 ${centered ? "items-center" : ""}`}>
        <cite className="font-display text-[1.7rem] font-semibold not-italic text-gold-300">{verse.reference}</cite>
        <span className="text-sm text-white/55">{translationNotice[verse.translation]}</span>
      </figcaption>
    </figure>
  );
}
