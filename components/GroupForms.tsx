"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { isValidCode, normalizeCode } from "@/lib/groups";
import { useT } from "@/components/I18nProvider";
import { card, errorText, hint, inputClass, primaryButton } from "@/components/ui";

/** Join with a 4-letter code, or create a new group. Both open the group page when done. */
export default function GroupForms({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const t = useT();
  const [code, setCode] = useState(normalizeCode(initialCode));
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<"join" | "create" | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  async function join(e: FormEvent) {
    e.preventDefault();
    if (!isValidCode(code)) return setJoinError(t.groups.codeInvalid);
    setBusy("join");
    setJoinError(null);
    const { data, error } = await createClient().rpc("join_group", { p_code: code });
    if (error || !data) {
      setBusy(null);
      return setJoinError(error ? t.groups.joinError : t.groups.notFound);
    }
    router.push(`/groups/${data as string}`);
    router.refresh();
  }

  async function create(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy("create");
    setCreateError(null);
    const { data, error } = await createClient().rpc("create_group", { p_name: name.trim() });
    const group = (data as { id: string }[] | null)?.[0];
    if (error || !group) {
      setBusy(null);
      return setCreateError(t.groups.createError);
    }
    router.push(`/groups/${group.id}`);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4">
      <form onSubmit={join} className={`${card} flex flex-col gap-3 p-4`}>
        <h2 className="font-bold text-ink">{t.groups.join}</h2>
        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(normalizeCode(e.target.value))}
            placeholder="ABCD"
            aria-label={t.groups.code}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            inputMode="text"
            className={`${inputClass} min-w-0 flex-1 text-center font-mono text-xl font-bold tracking-[0.4em] uppercase`}
          />
          <button type="submit" className={`${primaryButton} shrink-0`} disabled={busy !== null || code.length !== 4}>
            {busy === "join" ? t.groups.joining : t.groups.joinButton}
          </button>
        </div>
        <p className={hint}>{t.groups.codeHelp}</p>
        {joinError && <p className={errorText}>{joinError}</p>}
      </form>

      <form onSubmit={create} className={`${card} flex flex-col gap-3 p-4`}>
        <h2 className="font-bold text-ink">{t.groups.create}</h2>
        <div className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.groups.namePlaceholder}
            aria-label={t.groups.create}
            maxLength={60}
            className={`${inputClass} min-w-0 flex-1`}
          />
          <button type="submit" className={`${primaryButton} shrink-0`} disabled={busy !== null || !name.trim()}>
            {busy === "create" ? t.groups.creating : t.groups.createButton}
          </button>
        </div>
        {createError && <p className={errorText}>{createError}</p>}
      </form>
    </div>
  );
}
