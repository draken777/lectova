// Markdown for exam packs (formulas + code), same renderer as notes but without the note card.
// The exam page loads this with next/dynamic, so the big formula/code JavaScript only downloads when a pack is shown.
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import "katex/dist/katex.min.css";
import "highlight.js/styles/github.css";
import { tidyMath } from "@/lib/tidyMath";

export default function ExamMarkdown({ markdown }: { markdown: string }) {
  return (
    <div className="note-md [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex, rehypeHighlight]}>
        {tidyMath(markdown)}
      </ReactMarkdown>
    </div>
  );
}
