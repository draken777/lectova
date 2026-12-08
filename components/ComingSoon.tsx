/** Temporary placeholder for screens that are built later in mds/BUILD_PLAN.md. */
export default function ComingSoon({ day }: { day: string }) {
  return (
    <p className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-500">
      This screen is built on {day}.
    </p>
  );
}
