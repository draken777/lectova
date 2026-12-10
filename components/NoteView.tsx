// No "use client": pages render notes on the server, so phones skip ~600 KB of formula/code
// JavaScript. NoteLive loads it in the browser only when a note changes on screen.
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import "katex/dist/katex.min.css";
import "highlight.js/styles/github.css";
import { tidyMath } from "@/lib/tidyMath";

/** Renders AI notes: headings, lists, tables, LaTeX formulas and highlighted code. */
/** hideTitle: the page already shows the topic as its heading, so skip the note's own "# title". */
/** reveal: the note was just generated, so its blocks appear one by one (otherwise one soft fade-in). */
export default function NoteView({
  markdown,
  hideTitle = false,
  reveal = false,
}: {
  markdown: string;
  hideTitle?: boolean;
  reveal?: boolean;
}) {
  return (
    <article className={`note-md ${reveal ? "lv-reveal" : "lv-rise"} ${hideTitle ? "[&>h1:first-child]:hidden" : ""} rounded-2xl border border-black/5 bg-white px-5 py-6 shadow-card`}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex, rehypeHighlight]}>
        {tidyMath(markdown)}
      </ReactMarkdown>
    </article>
  );
}
