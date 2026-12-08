import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  title: string;
  children?: ReactNode;
  backHref?: string;
};

/** Mobile-first page frame: narrow column, title, optional back link. */
export default function PageShell({ title, children, backHref }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      {backHref && (
        <Link href={backHref} className="text-sm text-indigo-600">
          ← Back
        </Link>
      )}
      <h1 className="text-2xl font-bold">{title}</h1>
      {children}
    </main>
  );
}
