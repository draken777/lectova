"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/** Search field: results update as you type (short pause), or right away on the keyboard's Search key. */
export default function SearchBox({ initial, placeholder, clearLabel }: { initial: string; placeholder: string; clearLabel: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const go = (q: string) => {
    if (timer.current) clearTimeout(timer.current);
    const trimmed = q.trim();
    startTransition(() => router.replace(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search", { scroll: false }));
  };

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        go(value);
        inputRef.current?.blur(); // hide the phone keyboard to show results
      }}
      className="relative"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted">
        <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2" />
        <path d="M16 16l4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <input
        ref={inputRef}
        type="search"
        name="q"
        value={value}
        autoFocus={!initial}
        enterKeyHint="search"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={100}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => {
          const q = e.target.value;
          setValue(q);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => go(q), 350);
        }}
        className="h-12 w-full rounded-2xl border border-black/10 bg-white pr-11 pl-11 text-base shadow-card placeholder:text-muted/80 focus:border-brand-500 focus-visible:outline-none focus:ring-2 focus:ring-brand-100 [&::-webkit-search-cancel-button]:hidden"
      />
      {pending ? (
        <span className="absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" aria-hidden />
      ) : (
        value && (
          <button
            type="button"
            aria-label={clearLabel}
            onClick={() => {
              setValue("");
              go("");
              inputRef.current?.focus();
            }}
            className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted active:bg-black/5"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </button>
        )
      )}
    </form>
  );
}
