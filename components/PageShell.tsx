import Link from "next/link";
import type { ReactNode } from "react";
import Logo from "@/components/Logo";
import DesktopNav from "@/components/DesktopNav";

type Props = {
  title: string;
  children?: ReactNode;
  backHref?: string;
  backLabel?: string;
  /** Shown on the right of the top bar (e.g. a Settings link). */
  action?: ReactNode;
  /** Signed-in pages: on wide screens the top bar shows the logo and app links. */
  nav?: boolean;
};

/** Mobile-first page frame: sticky top bar with back link, large title, narrow column. */
export default function PageShell({ title, children, backHref, backLabel = "Back", action, nav }: Props) {
  return (
    <>
      <TopBar backHref={backHref} backLabel={backLabel} action={action} nav={nav} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pt-2 pb-10 lg:max-w-xl lg:pt-8">
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-ink">{title}</h1>
        {children}
      </main>
    </>
  );
}

export function TopBar({
  backHref,
  backLabel = "Back",
  action,
  center,
  nav,
}: {
  backHref?: string;
  backLabel?: string;
  action?: ReactNode;
  center?: ReactNode;
  /** Signed-in pages: on wide screens (lg+) swap the phone bar for logo + links + Snap. */
  nav?: boolean;
}) {
  const back = backHref && (
    <Link
      href={backHref}
      className="-ml-2 inline-flex h-10 max-w-full items-center gap-1 rounded-full px-2 text-[15px] font-medium text-brand-600 active:bg-brand-50 lg:hover:bg-brand-50"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0">
        <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="truncate">{backLabel}</span>
    </Link>
  );
  return (
    <header
      className={`sticky top-0 z-20 print:hidden border-b border-transparent bg-paper/85 backdrop-blur-md supports-[backdrop-filter]:bg-paper/70 ${
        nav ? "lg:border-line" : ""
      }`}
    >
      <div
        className={`mx-auto flex h-14 w-full max-w-md items-center justify-between gap-2 px-4 ${nav ? "lg:hidden" : "lg:max-w-6xl lg:px-8"}`}
      >
        <div className="min-w-0 flex-1">{back}</div>
        {center && <div className="shrink-0">{center}</div>}
        <div className="flex min-w-0 flex-1 justify-end">{action}</div>
      </div>
      {nav && (
        <div className="mx-auto hidden h-16 w-full max-w-7xl items-center gap-4 px-8 lg:flex">
          <Link href="/library" aria-label="Lectova" className="shrink-0">
            <Logo gradientId="lectova-logo-wide" />
          </Link>
          {back && (
            <>
              <span className="h-6 w-px shrink-0 bg-line" aria-hidden />
              <div className="flex min-w-0 flex-1">{back}</div>
            </>
          )}
          <div className="ml-auto shrink-0">
            <DesktopNav />
          </div>
        </div>
      )}
    </header>
  );
}
