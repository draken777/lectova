import Link from "next/link";
import { Suspense } from "react";
import PageShell from "@/components/PageShell";
import GroupForms from "@/components/GroupForms";
import Skeleton from "@/components/Skeleton";
import { card } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";
import type { GroupRow } from "@/lib/types";

// Groups: the ones you're in, plus join-with-code and create. /groups?code=ABCD fills in the code.
export default async function GroupsPage({ searchParams }: PageProps<"/groups">) {
  const t = await getT();
  const { code } = await searchParams;
  return (
    <PageShell title={t.groups.title} backHref="/library" backLabel={t.common.back} nav>
      <p className="-mt-2 text-sm text-muted">{t.groups.intro}</p>
      <GroupForms initialCode={typeof code === "string" ? code : ""} />
      <Suspense fallback={<Skeleton rows={2} />}>
        <GroupList />
      </Suspense>
    </PageShell>
  );
}

async function GroupList() {
  const t = await getT();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("groups")
    .select("id, name, code, group_members(count)")
    .order("created_at", { ascending: false });
  if (error) return <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{t.groups.loadError}</p>;
  const groups = (data ?? []) as (GroupRow & { group_members: { count: number }[] })[];

  return (
    <section className="flex flex-col gap-2 pt-2">
      <h2 className="px-0.5 text-xs font-bold tracking-[0.08em] text-muted uppercase">{t.groups.yourGroups}</h2>
      {groups.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/15 px-4 py-6 text-center text-sm text-muted">{t.groups.none}</p>
      ) : (
        <ul className={`${card} flex flex-col overflow-hidden`}>
          {groups.map((g, i) => (
            <li key={g.id} className={i > 0 ? "border-t border-ink/5" : ""}>
              <Link href={`/groups/${g.id}`} className="flex items-center gap-3 px-4 py-3.5 active:bg-ink/[0.03] lg:hover:bg-ink/[0.02]">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-xl" aria-hidden>
                  👥
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-ink">{g.name}</span>
                  <span className="block text-xs text-muted">{t.groups.members(g.group_members?.[0]?.count ?? 1)}</span>
                </span>
                <span className="shrink-0 rounded-lg bg-ink/[0.05] px-2 py-1 font-mono text-sm font-bold tracking-widest text-muted">{g.code}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
