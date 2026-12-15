"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/components/I18nProvider";
import Sheet from "@/components/Sheet";
import { errorText, secondaryButton } from "@/components/ui";

/** "Leave group" with a confirm sheet. Your notes leave with you (see leave_group in the database). */
export default function LeaveGroupButton({ groupId }: { groupId: string }) {
  const router = useRouter();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function leave() {
    setBusy(true);
    setError(null);
    const { error } = await createClient().rpc("leave_group", { p_group_id: groupId });
    if (error) {
      setBusy(false);
      return setError(t.groups.leaveError);
    }
    router.push("/groups");
    router.refresh();
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="h-11 rounded-xl px-4 text-sm font-semibold text-red-600 active:bg-red-50">
        {t.groups.leave}
      </button>
      {open && (
        <Sheet title={t.groups.leaveTitle} onClose={() => setOpen(false)}>
          <p className="-mt-2 text-sm text-muted">{t.groups.leaveText}</p>
          {error && <p className={errorText}>{error}</p>}
          <div className="flex gap-2">
            <button type="button" className={`${secondaryButton} flex-1`} onClick={() => setOpen(false)}>
              {t.common.cancel}
            </button>
            <button
              type="button"
              className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-red-600 px-4 font-semibold text-white transition active:scale-[0.98] disabled:opacity-60"
              disabled={busy}
              onClick={leave}
            >
              {busy ? t.groups.leaving : t.groups.leave}
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}
