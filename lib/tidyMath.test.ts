import { describe, expect, it } from "vitest";
import { estimateWidth, splitChain, tidyMath } from "./tidyMath";

const r = String.raw;

describe("tidyMath", () => {
  it("leaves a single short inline formula alone", () => {
    expect(tidyMath(r`Speed is $v=\omega R$ here.`)).toBe(r`Speed is $v=\omega R$ here.`);
  });

  it("splits inline formulas written back to back into display blocks", () => {
    const out = tidyMath(r`**Energy:** $\Delta K+\Delta U=0$ $(a)+(b)=0$ so done`);
    expect(out).toBe("**Energy:**\n\n$$\n" + r`\Delta K+\Delta U=0` + "\n$$\n\n$$\n(a)+(b)=0\n$$\n\nso done");
  });

  it("puts a one-line $$…$$ on its own lines", () => {
    expect(tidyMath("This gives $x=1$\n$$v=\\sqrt{2}$$")).toBe("This gives $x=1$\n\n$$\nv=\\sqrt{2}\n$$\n\n");
  });

  it("keeps proper multi-line display blocks", () => {
    const md = "Text\n\n$$\na=b\n$$\n\nMore";
    expect(tidyMath(md)).toBe(md);
  });

  it("does not touch code or escaped dollars", () => {
    const md = "```c\nprintf(\"$a$ $b$\");\n```\nand `$x$ $y$` costs \\$5 and \\$6.";
    expect(tidyMath(md)).toBe(md);
  });

  it("keeps a bold label intact around a formula (Example A bug)", () => {
    const out = tidyMath(r`**Example A: $$\sum_{n=1}^{\infty}(-1)^{n+1}\frac{5n+3}{2n-7}$$** (the blue fraction)`);
    expect(out).toBe(
      "**Example A:**\n\n$$\n" + r`\sum_{n=1}^{\infty}(-1)^{n+1}\frac{5n+3}{2n-7}` + "\n$$\n\n(the blue fraction)",
    );
  });

  it("keeps a formula inside its numbered list item (exam questions bug)", () => {
    const md = [
      "3. Explain why $$\\sum_{n=1}^{\\infty}(-1)^{n+1}\\frac{5n+3}{2n-7}$$ diverges.",
      "4. Show that it converges.",
      "5. What can you conclude?",
    ].join("\n");
    expect(tidyMath(md)).toBe(
      [
        "3. Explain why",
        "",
        "   $$",
        "   \\sum_{n=1}^{\\infty}(-1)^{n+1}\\frac{5n+3}{2n-7}",
        "   $$",
        "",
        "   diverges.",
        "4. Show that it converges.",
        "5. What can you conclude?",
      ].join("\n"),
    );
  });

  it("moves a trailing full stop into the formula", () => {
    expect(tidyMath(r`- so $$a_{n+1}\le a_{n}$$.`)).toBe("- so\n\n  $$\n  " + r`a_{n+1}\le a_{n}.` + "\n  $$\n\n");
  });

  it("keeps list indentation when nothing changes", () => {
    expect(tidyMath("  - nested $a$ and $b$ item")).toBe("  - nested $a$ and $b$ item");
  });
});

describe("splitChain", () => {
  it("does not split a chain that fits on a phone (a_{n+1} ≤ a_n bug)", () => {
    const eq = r`a_{n+1}=\frac{1}{(n+1)!}\le\frac{1}{n!}=a_{n}`;
    expect(splitChain(eq)).toBe(eq);
  });

  it("splits a wide chain at every relation, = and ≤ alike", () => {
    const eq = r`x_{cm}=\frac{1}{M}\int_{0}^{L}x\beta x\,dx=\frac{2M}{L^{2}}\frac{1}{M}\frac{x^{3}}{3}\Big|_{0}^{L}\le\frac{2}{3}L`;
    expect(splitChain(eq)).toBe(
      r`\begin{aligned}x_{cm} &= \frac{1}{M}\int_{0}^{L}x\beta x\,dx \\ &= \frac{2M}{L^{2}}\frac{1}{M}\frac{x^{3}}{3}\Big|_{0}^{L} \\ &\le \frac{2}{3}L\end{aligned}`,
    );
  });

  it("splits a wide ⇒ chain into one step per line", () => {
    const eq = r`\int_{0}^{L}\beta x\,dx=M \Rightarrow \frac{\beta L^{2}}{2}=M \Rightarrow \beta=\frac{2M}{L^{2}}`;
    expect(splitChain(eq)).toBe(
      r`\begin{gathered}\int_{0}^{L}\beta x\,dx=M \\ \Rightarrow \frac{\beta L^{2}}{2}=M \\ \Rightarrow \beta=\frac{2M}{L^{2}}\end{gathered}`,
    );
  });

  it("never splits inside braces or existing environments", () => {
    const inBraces = r`\frac{a=b=c=d=e=f=g=h=i=j=k=l=m=n=o=p=q=r=s}{2}`;
    expect(splitChain(inBraces)).toBe(inBraces);
    const env = r`\begin{aligned}a&=b\\&=c\end{aligned}`;
    expect(splitChain(env)).toBe(env);
  });

  it("estimates fractions by their wider part", () => {
    expect(estimateWidth(r`\frac{1}{n!}`)).toBeLessThan(2);
    expect(estimateWidth(r`a=b`)).toBeCloseTo(2.8);
  });
});
