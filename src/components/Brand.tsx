import Image from "next/image";

/**
 * Church lockup: the Seventh-day Adventist symbol and the church name.
 * The symbol was taken from the church's own Vespers poster; replace
 * public/brand/sda-symbol-*.png with the official files from
 * identity.adventist.org (same file names) before launch.
 */
export function Wordmark({ inverted = true, size = "md" }: { inverted?: boolean; size?: "md" | "lg" }) {
  const symbol = size === "lg" ? 50 : 40;
  return (
    <span className="flex items-center gap-3.5">
      <Image
        src={inverted ? "/brand/sda-symbol-white.png" : "/brand/sda-symbol-navy.png"}
        alt=""
        width={symbol}
        height={Math.round((symbol * 446) / 483)}
        priority
      />
      <span aria-hidden="true" className={`h-10 w-px ${inverted ? "bg-gold-500/60" : "bg-navy-800/25"}`} />
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-semibold tracking-[-0.005em] ${size === "lg" ? "text-[1.7rem]" : "text-[1.2rem] sm:text-[1.45rem]"} ${inverted ? "text-white" : "text-navy-800"}`}
        >
          Terézváros International
        </span>
        <span className={`mt-1 text-[0.75rem] tracking-[0.06em] ${size === "md" ? "hidden sm:block" : ""} ${inverted ? "text-gold-300" : "text-muted"}`}>
          Seventh-day Adventist Church
        </span>
      </span>
    </span>
  );
}
