"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/components/I18nProvider";

/** Top-bar links for wide screens (laptops). Phones keep the floating Snap button and back links. */
export default function DesktopNav() {
  const t = useT();
  const path = usePathname();
  const links = [
    { href: "/library", label: t.auth.home, active: path === "/library" || path.startsWith("/class") || path.startsWith("/note") },
    { href: "/groups", label: t.groups.title, active: path.startsWith("/groups") },
    { href: "/exam", label: t.exam.nav, active: path === "/exam" },
    { href: "/search", label: t.search.title, active: path === "/search" },
    { href: "/settings", label: t.home.settings, active: path === "/settings" },
  ];
  return (
    <nav className="flex items-center gap-1">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={`rounded-full px-3.5 py-2 text-[15px] font-semibold transition ${
            l.active ? "bg-brand-50 text-accent-strong" : "text-muted hover:bg-ink/[0.04] hover:text-ink"
          }`}
        >
          {l.label}
        </Link>
      ))}
      <Link
        href="/snap"
        className="ml-2 inline-flex h-10 items-center gap-2 rounded-full bg-brand-600 pr-4.5 pl-3.5 text-[15px] font-semibold text-white shadow-sm transition hover:bg-brand-700"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M4 8.5A2.5 2.5 0 016.5 6h1.2l1.1-1.6A1 1 0 019.6 4h4.8a1 1 0 01.8.4L16.3 6h1.2A2.5 2.5 0 0120 8.5v8a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 16.5v-8z"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle cx="12" cy="12.5" r="3.3" stroke="currentColor" strokeWidth="2" />
        </svg>
        {t.home.snapShort}
      </Link>
    </nav>
  );
}
