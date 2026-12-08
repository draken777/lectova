import type { ReactNode } from "react";
import Logo from "@/components/Logo";
import { TopBar } from "@/components/PageShell";

/** Frame for the login and signup pages: logo, title, subtitle. */
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <>
      <TopBar backHref="/" backLabel="Home" />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-4 pb-10">
        <div className="flex flex-col items-center gap-4 text-center">
          <Logo size="lg" />
          <div>
            <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-ink">{title}</h1>
            <p className="mt-1 text-sm text-muted">{subtitle}</p>
          </div>
        </div>
        {children}
      </main>
    </>
  );
}
