import Link from "next/link";
import { Suspense } from "react";
import { TopBar } from "@/components/PageShell";
import SearchBox from "@/components/SearchBox";
import Skeleton from "@/components/Skeleton";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { getDict, intlLocale } from "@/lib/i18n";
import { previewText } from "@/lib/preview";
import { cleanQuery, highlight, likePattern, snippet } from "@/lib/search";

type Hit = {
  id: string;
  topic: string | null;
  content_md: string | null;
  week_number: number;
  taken_at: string;
  classes: { name: string; color: string } | { name: string; color: string }[] | null;
};

const SELECT = "id, topic, content_md, week_number, taken_at, classes(name, color)";
const LIMIT = 40;

// Search across all of your own notes: titles and note text (formulas included).
// Row Level Security on `notes` means the database only ever returns the logged-in student's notes.
export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const t = getDict(await getLocale());
  const raw = (await searchParams).q;
  const typed = typeof raw === "string" ? raw : "";
  const q = cleanQuery(typed);
  return (
    <>
      <TopBar backHref="/library" backLabel={t.auth.home} nav />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pt-2 pb-16 lg:max-w-3xl lg:pt-8">
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight">{t.search.title}</h1>
        <SearchBox initial={typed} placeholder={t.search.placeholder} clearLabel={t.search.clear} />
        {q ? (
          <Suspense key={q} fallback={<Skeleton rows={3} />}>
            <Results q={q} />
          </Suspense>
        ) : typed.trim() ? (
          <p className="px-1 text-sm text-muted">{t.search.tooShort}</p>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-brand-200 bg-surface/70 px-6 py-10 text-center">
            <span className="text-4xl" aria-hidden>🔎</span>
            <p className="text-[15px] font-semibold text-ink">{t.search.intro}</p>
            <p className="text-sm text-muted">{t.search.examples}</p>
          </div>
        )}
      </main>
    </>
  );
}

async function Results({ q }: { q: string }) {
  const locale = await getLocale();
  const t = getDict(locale);
  const supabase = await createClient();
  const pattern = likePattern(q);
  // Two simple queries (title, then text) instead of one OR filter, so commas and brackets in formulas can't break the query.
  const [byTopic, byText] = await Promise.all([
    supabase.from("notes").select(SELECT).ilike("topic", pattern).order("taken_at", { ascending: false }).limit(LIMIT),
    supabase.from("notes").select(SELECT).ilike("content_md", pattern).order("taken_at", { ascending: false }).limit(LIMIT),
  ]);

  if (byTopic.error || byText.error) {
    return <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{t.search.error}</p>;
  }

  // Title matches first, then text matches; each note once.
  const seen = new Set<string>();
  const hits: Hit[] = [];
  for (const n of [...(byTopic.data ?? []), ...(byText.data ?? [])] as Hit[]) {
    if (seen.has(n.id) || hits.length >= LIMIT) continue;
    seen.add(n.id);
    hits.push(n);
  }

  if (hits.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-ink/15 bg-surface/60 px-6 py-10 text-center">
        <span className="text-4xl" aria-hidden>🤷</span>
        <p className="font-semibold break-words text-ink">{t.search.none(q)}</p>
        <p className="text-sm text-muted">{t.search.noneTip}</p>
      </div>
    );
  }

  const dateFmt = new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "short" });

  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-0.5 text-xs font-bold tracking-[0.08em] text-muted uppercase">{t.search.results(hits.length)}</h2>
      <ul className="flex flex-col overflow-hidden rounded-2xl border border-ink/5 bg-surface shadow-card">
        {hits.map((n, i) => {
          const cls = Array.isArray(n.classes) ? n.classes[0] : n.classes;
          const topic = n.topic || t.classPage.untitled;
          const piece = snippet(n.content_md, q) ?? previewText(n.content_md, 140);
          return (
            <li key={n.id} className={i > 0 ? "border-t border-ink/5" : ""}>
              <Link href={`/note/${n.id}`} className="flex items-start gap-3 px-4 py-3 active:bg-ink/[0.03]">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: cls?.color ?? "#64748b" }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    <Marked text={topic} q={q} />
                  </span>
                  {piece && (
                    <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug break-words text-ink/65">
                      <Marked text={piece} q={q} />
                    </span>
                  )}
                  <span className="mt-0.5 block truncate text-xs text-muted">
                    {[cls?.name, t.common.week(n.week_number), dateFmt.format(new Date(n.taken_at))].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Marked({ text, q }: { text: string; q: string }) {
  return (
    <>
      {highlight(text, q).map((s, i) =>
        s.hit ? (
          <mark key={i} className="rounded-sm bg-brand-100 text-accent-strong">
            {s.text}
          </mark>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </>
  );
}
