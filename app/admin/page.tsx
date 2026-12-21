import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TopBar } from "@/components/PageShell";
import Skeleton from "@/components/Skeleton";
import { card } from "@/components/ui";
import { createAdminClient, createClient } from "@/lib/supabase/server";

// Private stats page. Only emails in ADMIN_EMAILS (comma separated) can open it; everyone else gets 404.
export const metadata: Metadata = { title: "Admin · Lectova", robots: { index: false, follow: false } };

const DAY = 24 * 60 * 60 * 1000;

/** Time windows for the stats (a helper, so React's purity lint doesn't flag Date.now in render). */
function windows() {
  const now = Date.now();
  return { weekAgo: new Date(now - 7 * DAY).toISOString(), dayAgo: new Date(now - DAY).toISOString() };
}

function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export default function AdminPage() {
  return (
    <>
      <TopBar backHref="/library" backLabel="App" />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 pt-2 pb-12">
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight">Admin</h1>
        <Suspense fallback={<Skeleton rows={6} />}>
          <AdminContent />
        </Suspense>
      </main>
    </>
  );
}

async function AdminContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // Google sign-in only. With "Confirm email" off in Supabase, a password account's email is never
  // checked, so anyone could sign up with an admin's address. Google proves who owns it.
  const { data: claimsData } = await supabase.auth.getClaims();
  const viaGoogle = claimsData?.claims.amr?.some((m) => (typeof m === "string" ? m : m.method) === "oauth");
  const googleEmail = user?.identities?.find((i) => i.provider === "google")?.identity_data?.email;
  if (!viaGoogle || typeof googleEmail !== "string" || !adminEmails().includes(googleEmail.toLowerCase())) notFound();

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Add SUPABASE_SERVICE_ROLE_KEY in Vercel to see stats.</p>;
  }
  const admin = createAdminClient();
  const { weekAgo, dayAgo } = windows();

  const [usersRes, notesRes, usageRes] = await Promise.all([
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    admin.from("notes").select("user_id, created_at, status").limit(50000),
    admin.from("ai_usage").select("user_id, created_at").gte("created_at", dayAgo).limit(50000),
  ]);
  const users = usersRes.data?.users ?? [];
  const notes = notesRes.data ?? [];
  const usage = usageRes.data ?? [];
  const limit = Number(process.env.DAILY_NOTE_LIMIT) || 10;

  const notesByUser = new Map<string, number>();
  for (const n of notes) notesByUser.set(n.user_id, (notesByUser.get(n.user_id) ?? 0) + 1);
  const usageByUser = new Map<string, number>();
  for (const u of usage) usageByUser.set(u.user_id, (usageByUser.get(u.user_id) ?? 0) + 1);
  const emailOf = new Map(users.map((u) => [u.id, u.email ?? "(no email)"]));

  const stats = [
    { label: "Total users", value: users.length },
    { label: "New users (7 days)", value: users.filter((u) => u.created_at >= weekAgo).length },
    { label: "Weekly active", value: new Set(notes.filter((n) => n.created_at >= weekAgo).map((n) => n.user_id)).size, hint: "made a note in 7 days" },
    { label: "Total notes", value: notes.length },
    { label: "Notes (24h)", value: notes.filter((n) => n.created_at >= dayAgo).length },
    { label: "AI runs (24h)", value: usage.length, hint: `limit ${limit} per user` },
    { label: "Users at limit", value: [...usageByUser.values()].filter((c) => c >= limit).length },
    { label: "Failed notes", value: notes.filter((n) => n.status === "failed").length },
  ];

  const recent = [...users].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 20);
  const top = [...notesByUser.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Baku" });

  return (
    <>
      {(usersRes.error || notesRes.error) && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">Some stats failed to load: {usersRes.error?.message ?? notesRes.error?.message}</p>
      )}
      <div className="grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <div key={s.label} className={`${card} p-4`}>
            <p className="text-xs font-medium text-muted">{s.label}</p>
            <p className="text-2xl font-bold tabular-nums">{s.value}</p>
            {s.hint && <p className="text-[11px] text-muted">{s.hint}</p>}
          </div>
        ))}
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-xs font-semibold tracking-wider text-muted uppercase">Recent sign-ups</h2>
        <ul className={`${card} divide-y divide-ink/5 overflow-hidden`}>
          {recent.map((u) => (
            <li key={u.id} className="flex items-center gap-3 px-4 py-3 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{u.email}</span>
                <span className="text-xs text-muted">
                  {fmt(u.created_at)} · {u.app_metadata?.provider ?? "email"}
                  {!u.email_confirmed_at && " · not confirmed"}
                </span>
              </span>
              <span className="shrink-0 text-xs font-semibold text-muted">{notesByUser.get(u.id) ?? 0} notes</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-xs font-semibold tracking-wider text-muted uppercase">Top users by notes</h2>
        <ul className={`${card} divide-y divide-ink/5 overflow-hidden`}>
          {top.length === 0 && <li className="px-4 py-3 text-sm text-muted">No notes yet.</li>}
          {top.map(([id, count], i) => (
            <li key={id} className="flex items-center gap-3 px-4 py-3 text-sm">
              <span className="w-5 text-muted">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{emailOf.get(id) ?? id}</span>
              <span className="text-xs text-muted">{usageByUser.get(id) ?? 0} today</span>
              <span className="font-semibold tabular-nums">{count}</span>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-center text-xs text-muted">Times in Baku time · up to 1,000 users shown</p>
    </>
  );
}
