/** Temporary placeholder for screens that are built later in mds/BUILD_PLAN.md. */
export default function ComingSoon({ day }: { day: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-black/15 p-4 text-sm text-muted">
      This screen is built on {day}.
    </p>
  );
}
