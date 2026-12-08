/** Lectova mark: a small chalkboard with a chalk line, plus the wordmark. */
export default function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const box = size === "lg" ? "h-11 w-11 rounded-xl" : "h-8 w-8 rounded-lg";
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`relative flex ${box} items-center justify-center bg-board shadow-sm ring-2 ring-[#c9a46a]`}>
        <span className="absolute top-[30%] left-[22%] h-[2px] w-[56%] rounded bg-white/85" />
        <span className="absolute top-[50%] left-[22%] h-[2px] w-[38%] rounded bg-white/60" />
        <span className="absolute top-[68%] left-[22%] h-[2px] w-[46%] rounded bg-white/40" />
      </span>
      <span className={`font-bold tracking-tight text-ink ${size === "lg" ? "text-2xl" : "text-lg"}`}>Lectova</span>
    </span>
  );
}
