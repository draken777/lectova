import { describe, expect, it } from "vitest";
import { splitChain, tidyMath } from "./tidyMath";

describe("tidyMath", () => {
  it("leaves a single inline formula alone", () => {
    expect(tidyMath("Speed is $v=\\omega R$ here.")).toBe("Speed is $v=\\omega R$ here.");
  });

  it("splits inline formulas written back to back into display blocks", () => {
    const out = tidyMath("**Energy:** $\\Delta K+\\Delta U=0$ $(a)+(b)=0$ so done");
    expect(out).toBe("**Energy:**\n\n$$\n\\Delta K+\\Delta U=0\n$$\n\n$$\n(a)+(b)=0\n$$\n\nso done");
  });

  it("puts a one-line $$…$$ on its own lines", () => {
    expect(tidyMath("This gives $x=1$\n$$v=\\sqrt{2}$$")).toBe("This gives $x=1$\n\n$$\nv=\\sqrt{2}\n$$\n\n");
  });

  it("keeps proper multi-line display blocks working", () => {
    const md = "Text\n\n$$\na=b\n$$\n\nMore";
    expect(tidyMath(md)).toBe("Text\n\n$$\na=b\n$$\n\nMore");
  });

  it("does not touch code", () => {
    const md = "```c\nprintf(\"$a$ $b$\");\n```\nand `$x$ $y$`";
    expect(tidyMath(md)).toBe(md);
  });

  it("moves a long equation to its own line", () => {
    const eq = String.raw`x_{cm}=\frac{1}{M}\int_{0}^{L}x\beta x\,dx=\frac{2}{3}L`;
    expect(tidyMath(`**Centre of mass:** $${eq}$`)).toBe(`**Centre of mass:**\n\n$$\n${splitChain(eq)}\n$$\n\n`);
  });

  it("keeps list indentation when nothing changes", () => {
    expect(tidyMath("  - nested $a$ and $b$ item")).toBe("  - nested $a$ and $b$ item");
  });

  it("splits a long = chain into aligned lines", () => {
    const eq = String.raw`I=\int x^{2}\,dm=\int x^{2}\beta x\,dx=\frac{2M}{L^{2}}\frac{x^{4}}{4}=\frac{ML^{2}}{2}`;
    expect(splitChain(eq)).toBe(
      String.raw`\begin{aligned}I &= \int x^{2}\,dm \\ &= \int x^{2}\beta x\,dx \\ &= \frac{2M}{L^{2}}\frac{x^{4}}{4} \\ &= \frac{ML^{2}}{2}\end{aligned}`,
    );
  });

  it("splits a long ⇒ chain one step per line", () => {
    const eq = String.raw`\int_{0}^{L}\beta x\,dx=M \Rightarrow \frac{\beta L^{2}}{2}=M \Rightarrow \beta=\frac{2M}{L^{2}}`;
    expect(splitChain(eq)).toBe(
      String.raw`\begin{gathered}\int_{0}^{L}\beta x\,dx=M \\ \Rightarrow \frac{\beta L^{2}}{2}=M \\ \Rightarrow \beta=\frac{2M}{L^{2}}\end{gathered}`,
    );
  });

  it("does not split short equations or ones inside braces", () => {
    expect(splitChain("a=b=c")).toBe("a=b=c");
    expect(splitChain(String.raw`\frac{a=b=c=d=e=f=g=h=i=j=k=l=m=n=o}{2}+xxxxxxxxxx`)).toBe(
      String.raw`\frac{a=b=c=d=e=f=g=h=i=j=k=l=m=n=o}{2}+xxxxxxxxxx`,
    );
  });

  it("ignores escaped dollars (money)", () => {
    expect(tidyMath("It costs \\$5 and \\$6.")).toBe("It costs \\$5 and \\$6.");
  });
});
