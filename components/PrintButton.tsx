"use client";

/** Opens the print dialog; "Save as PDF" there gives a clean PDF of just the note. */
export default function PrintButton({ label, fileName, className }: { label: string; fileName: string; className?: string }) {
  function print() {
    const original = document.title;
    document.title = fileName; // becomes the PDF file name
    window.addEventListener("afterprint", () => (document.title = original), { once: true });
    window.print();
  }
  return (
    <button type="button" onClick={print} className={className}>
      {label}
    </button>
  );
}
