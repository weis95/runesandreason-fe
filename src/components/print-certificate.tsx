'use client';
export function PrintCertificate() {
  return (
    <button className="gold print-button" onClick={() => window.print()}>
      Print or save as PDF
    </button>
  );
}
