"use client";

import { useState } from "react";
import { useT } from "@/components/I18nProvider";
import { card, secondaryButton } from "@/components/ui";

/** The group's join code, big, with Copy and (on phones) the system share sheet. */
export default function GroupCode({ name, code }: { name: string; code: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      window.prompt(t.groups.copyCode, code);
    }
  }

  async function invite() {
    const url = `${window.location.origin}/groups?code=${code}`;
    await navigator.share({ title: name, text: t.groups.inviteText(name, code), url }).catch(() => {});
  }

  return (
    <div className={`${card} flex items-center gap-3 p-4`}>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold tracking-[0.08em] text-muted uppercase">{t.groups.code}</p>
        <p className="font-mono text-3xl font-bold tracking-[0.35em] text-ink select-all">{code}</p>
      </div>
      <button type="button" onClick={copy} className={`${secondaryButton} shrink-0 px-3 text-sm`}>
        {copied ? t.groups.copied : t.groups.copyCode}
      </button>
      {canShare && (
        <button type="button" onClick={invite} className={`${secondaryButton} shrink-0 px-3 text-sm`}>
          {t.groups.invite}
        </button>
      )}
    </div>
  );
}
