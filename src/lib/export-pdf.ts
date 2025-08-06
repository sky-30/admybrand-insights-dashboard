import html2canvas from "html2canvas";
import jsPDF from "jspdf";

export async function exportSectionToPDF(element: HTMLElement, filename = "ADmyBRAND-Insights.pdf") {
  // Render DOM to canvas (scale 2 for sharper output)
  const canvas = await html2canvas(element, { scale: 2, useCORS: true, backgroundColor: null });
  const img = canvas.toDataURL("image/png");

  const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  // Fit image to page (preserve aspect ratio)
  const ratio = Math.min(pageWidth / canvas.width, pageHeight / canvas.height);
  const w = canvas.width * ratio;
  const h = canvas.height * ratio;

  // Center on page
  const x = (pageWidth - w) / 2;
  const y = (pageHeight - h) / 2;

  pdf.addImage(img, "PNG", x, y, w, h);
  pdf.save(filename);
}
