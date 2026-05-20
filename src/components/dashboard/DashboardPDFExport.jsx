import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FileDown, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const TAB_LABELS = {
  summary: 'Resumo',
  interactive: 'Dashboard Interativo',
  insights: 'IA Insights',
  comparativo: 'Comparativo de Desempenho',
};

async function loadDeps() {
  const [{ default: jsPDF }, html2canvas] = await Promise.all([
    import('jspdf'),
    new Promise((resolve, reject) => {
      if (window.html2canvas) return resolve(window.html2canvas);
      const s = document.createElement('script');
      s.src = 'https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js';
      s.onload = () => resolve(window.html2canvas);
      s.onerror = reject;
      document.head.appendChild(s);
    }),
  ]);
  return { jsPDF, html2canvas };
}

export default function DashboardPDFExport({ activeTab, summaryData, summaryFilters, filteredCount }) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const exportPDF = async () => {
    setLoading(true);
    try {
      const { jsPDF, html2canvas } = await loadDeps();

      // Find the active tab content panel
      const tabPanel = document.querySelector('[role="tabpanel"][data-state="active"]');
      if (!tabPanel) throw new Error('Painel não encontrado');

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const PAGE_W = 210;
      const PAGE_H = 297;
      const MARGIN = 12;
      const CONTENT_W = PAGE_W - MARGIN * 2;

      // ── Header ──────────────────────────────────────────────────────────
      pdf.setFillColor(124, 58, 237); // violet-600
      pdf.rect(0, 0, PAGE_W, 28, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Rotas Assessment', MARGIN, 12);
      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Aba: ${TAB_LABELS[activeTab] || activeTab}`, MARGIN, 19);

      const now = new Date();
      const dateStr = now.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
      const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      pdf.text(`Gerado em ${dateStr} às ${timeStr}`, PAGE_W - MARGIN, 19, { align: 'right' });

      let cursorY = 34;

      // ── KPI summary strip (only for summary tab) ──────────────────────
      if (activeTab === 'summary' && summaryData) {
        const kpis = [
          { label: 'Avaliações', value: summaryData.totalEvaluations },
          { label: 'Formulários', value: summaryData.totalForms },
          { label: 'Avaliadores', value: summaryData.totalEvaluators },
          { label: 'Pontuação Média', value: `${summaryData.averageScore}%` },
        ];
        const boxW = CONTENT_W / kpis.length - 2;
        kpis.forEach((kpi, i) => {
          const x = MARGIN + i * (boxW + 2.7);
          pdf.setFillColor(248, 250, 252);
          pdf.setDrawColor(226, 232, 240);
          pdf.roundedRect(x, cursorY, boxW, 18, 2, 2, 'FD');
          pdf.setTextColor(100, 116, 139);
          pdf.setFontSize(7);
          pdf.setFont('helvetica', 'normal');
          pdf.text(kpi.label.toUpperCase(), x + boxW / 2, cursorY + 6, { align: 'center' });
          pdf.setTextColor(15, 23, 42);
          pdf.setFontSize(13);
          pdf.setFont('helvetica', 'bold');
          pdf.text(String(kpi.value), x + boxW / 2, cursorY + 14, { align: 'center' });
        });
        cursorY += 24;

        // Active filters info
        const activeF = Object.entries(summaryFilters || {}).filter(([, v]) => v);
        if (activeF.length > 0) {
          pdf.setFontSize(7.5);
          pdf.setFont('helvetica', 'italic');
          pdf.setTextColor(100, 116, 139);
          const filterText = 'Filtros: ' + activeF.map(([k, v]) => `${k}: ${v}`).join(' · ');
          pdf.text(filterText, MARGIN, cursorY, { maxWidth: CONTENT_W });
          cursorY += 6;
        }
      }

      // ── Capture tab content as image ─────────────────────────────────
      const availableH = PAGE_H - cursorY - MARGIN;

      // Clone to avoid scroll/overflow constraints
      const clone = tabPanel.cloneNode(true);
      clone.style.cssText = `
        position:absolute; top:-99999px; left:-99999px;
        width:${tabPanel.offsetWidth}px; height:auto;
        max-height:none; overflow:visible; background:#f8fafc;
        padding:16px; box-sizing:border-box;
      `;
      // Remove action buttons from clone to keep it clean
      clone.querySelectorAll('button, [data-no-pdf]').forEach(el => el.remove());
      document.body.appendChild(clone);
      await new Promise(r => setTimeout(r, 200));

      const canvas = await html2canvas(clone, {
        useCORS: true,
        scale: 1.8,
        backgroundColor: '#f8fafc',
        logging: false,
        windowWidth: tabPanel.offsetWidth,
      });
      document.body.removeChild(clone);

      const imgW = CONTENT_W;
      const imgH = (canvas.height / canvas.width) * imgW;
      const imgData = canvas.toDataURL('image/jpeg', 0.88);

      // If image fits in one page
      if (imgH <= availableH) {
        pdf.addImage(imgData, 'JPEG', MARGIN, cursorY, imgW, imgH);
      } else {
        // Paginate tall content
        let srcY = 0;
        let isFirst = true;
        const pixelsPerMm = canvas.width / imgW;

        while (srcY < canvas.height) {
          const slotH = isFirst ? availableH : PAGE_H - MARGIN * 2;
          const slotPx = slotH * pixelsPerMm;
          const startY = isFirst ? cursorY : MARGIN;

          const sliceCanvas = document.createElement('canvas');
          sliceCanvas.width = canvas.width;
          sliceCanvas.height = Math.min(slotPx, canvas.height - srcY);
          const ctx = sliceCanvas.getContext('2d');
          ctx.drawImage(canvas, 0, srcY, canvas.width, sliceCanvas.height, 0, 0, canvas.width, sliceCanvas.height);

          const sliceH = (sliceCanvas.height / canvas.width) * imgW;
          if (!isFirst) pdf.addPage();
          pdf.addImage(sliceCanvas.toDataURL('image/jpeg', 0.88), 'JPEG', MARGIN, startY, imgW, sliceH);

          srcY += slotPx;
          isFirst = false;
        }
      }

      // ── Footer on every page ──────────────────────────────────────────
      const totalPages = pdf.internal.getNumberOfPages();
      for (let p = 1; p <= totalPages; p++) {
        pdf.setPage(p);
        pdf.setDrawColor(226, 232, 240);
        pdf.line(MARGIN, PAGE_H - 10, PAGE_W - MARGIN, PAGE_H - 10);
        pdf.setFontSize(7);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(148, 163, 184);
        pdf.text('Rotas Assessment — Relatório de Performance', MARGIN, PAGE_H - 6);
        pdf.text(`Página ${p} de ${totalPages}`, PAGE_W - MARGIN, PAGE_H - 6, { align: 'right' });
      }

      const fileName = `Relatorio_${TAB_LABELS[activeTab]?.replace(/\s+/g, '_') || activeTab}_${now.toISOString().split('T')[0]}.pdf`;
      pdf.save(fileName);
      toast({ title: 'PDF gerado com sucesso!', description: fileName });
    } catch (err) {
      console.error(err);
      toast({ title: 'Erro ao gerar PDF', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={exportPDF}
      disabled={loading}
      className="border-slate-200 hover:bg-slate-50 text-slate-600 gap-1.5 text-xs"
    >
      {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
      {loading ? 'Gerando PDF…' : 'Exportar PDF'}
    </Button>
  );
}