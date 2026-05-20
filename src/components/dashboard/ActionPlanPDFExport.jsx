import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { FileDown, Loader2 } from 'lucide-react';

const STATUS_LABELS = {
  em_andamento: 'Em Andamento',
  concluido:    'Concluido',
  cancelado:    'Cancelado',
};

const ACAO_STATUS_LABELS = {
  pendente:     'Pendente',
  em_andamento: 'Em Andamento',
  concluida:    'Concluida',
};

function safeDateFormat(dateStr, fmt) {
  try { return format(parseISO(dateStr), fmt, { locale: ptBR }); }
  catch { return dateStr || ''; }
}

function generatePDF(plan, insightReport) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const PW = 210, PH = 297;
  const ML = 15, MR = 15;
  const CW = PW - ML - MR;
  let y = 0;

  // Helper: check if we need a new page
  const checkPage = (need = 20) => {
    if (y + need > PH - 18) { doc.addPage(); y = 20; }
  };

  // Helper: section header with left color accent
  const sectionHeader = (title, r, g, b) => {
    checkPage(14);
    doc.setFillColor(r, g, b);
    doc.rect(ML, y, 3, 8, 'F');
    doc.setFillColor(r + 40 > 255 ? 255 : r + 40, g + 40 > 255 ? 255 : g + 40, b + 40 > 255 ? 255 : b + 40);
    doc.rect(ML + 3, y, CW - 3, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(r - 30 < 0 ? 0 : r - 30, g - 30 < 0 ? 0 : g - 30, b - 30 < 0 ? 0 : b - 30);
    doc.text(title, ML + 7, y + 5.5);
    y += 11;
  };

  // ─── HEADER ──────────────────────────────────────────
  // Background
  doc.setFillColor(67, 56, 202);
  doc.rect(0, 0, PW, 50, 'F');

  // Accent stripe
  doc.setFillColor(109, 40, 217);
  doc.rect(0, 0, 5, 50, 'F');

  // Icon circle
  doc.setFillColor(255, 255, 255);
  doc.circle(27, 22, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(67, 56, 202);
  doc.text('PA', 23.5, 25.5);

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text('PLANO DE ACAO', 42, 19);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(199, 210, 254);
  doc.text(insightReport.analysisSubjectName || '', 42, 29);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(165, 180, 252);
  const subtitle = `${insightReport.formTitle || 'Formulario'} | Periodo: ${insightReport.period || ''}`;
  doc.text(subtitle, 42, 38);

  // Status badge top-right
  const statusLabel = STATUS_LABELS[plan.status] || plan.status;
  const statusColors = {
    em_andamento: [59, 130, 246],
    concluido:    [34, 197, 94],
    cancelado:    [239, 68, 68],
  };
  const sColor = statusColors[plan.status] || [148, 163, 184];
  doc.setFillColor(sColor[0], sColor[1], sColor[2]);
  doc.roundedRect(PW - MR - 40, 10, 38, 10, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(statusLabel, PW - MR - 21, 16.5, { align: 'center' });

  // Dates top-right
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(165, 180, 252);
  doc.text(`Criado em: ${safeDateFormat(plan.created_date, 'dd/MM/yyyy')}`, PW - MR - 2, 28, { align: 'right' });
  doc.text(`Por: ${plan.createdByUserName || 'N/A'}`, PW - MR - 2, 35, { align: 'right' });

  y = 57;

  // Meta bar
  doc.setFillColor(238, 242, 255);
  doc.setDrawColor(199, 210, 254);
  doc.roundedRect(ML, y, CW, 12, 2, 2, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(79, 70, 229);

  const acoesConcluidas = (plan.acoes || []).filter(a => a.status === 'concluida').length;
  const totalAcoes = (plan.acoes || []).length;
  const totalAcomp = (plan.acompanhamentos || []).length;

  const metaItems = [
    `Tipo: ${insightReport.analysisType || 'N/A'}`,
    `Acoes: ${acoesConcluidas}/${totalAcoes} concluidas`,
    `Acompanhamentos: ${totalAcomp}`,
    `Periodo: ${insightReport.period || 'N/A'}`,
  ];
  const colW = CW / metaItems.length;
  metaItems.forEach((item, i) => {
    doc.text(item, ML + (i * colW) + 4, y + 7.5);
  });

  y += 18;

  // ─── OBJETIVOS ───────────────────────────────────────
  sectionHeader('OBJETIVOS DO PLANO', 67, 56, 202);

  const objLines = doc.splitTextToSize(plan.objetivos || 'Nao informado.', CW - 10);
  const objH = objLines.length * 5.5 + 10;
  checkPage(objH);

  doc.setFillColor(248, 247, 255);
  doc.setDrawColor(199, 210, 254);
  doc.roundedRect(ML, y, CW, objH, 2, 2, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 27, 75);
  doc.text(objLines, ML + 5, y + 8);

  y += objH + 8;

  // ─── ACOES ───────────────────────────────────────────
  checkPage(20);
  sectionHeader(`ACOES DO PLANO  (${acoesConcluidas}/${totalAcoes} concluidas)`, 21, 128, 61);

  // Progress bar
  checkPage(10);
  const pbW = CW - 8;
  const pct = totalAcoes > 0 ? acoesConcluidas / totalAcoes : 0;
  doc.setFillColor(226, 232, 240);
  doc.roundedRect(ML + 4, y, pbW, 4.5, 2, 2, 'F');
  if (pct > 0) {
    doc.setFillColor(34, 197, 94);
    doc.roundedRect(ML + 4, y, pbW * pct, 4.5, 2, 2, 'F');
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`${Math.round(pct * 100)}%`, ML + 4 + pbW / 2, y + 3.5, { align: 'center' });
  y += 9;

  if (totalAcoes === 0) {
    checkPage(14);
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(ML, y, CW, 12, 2, 2, 'FD');
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    doc.text('Nenhuma acao cadastrada neste plano.', ML + 5, y + 8);
    y += 16;
  } else {
    (plan.acoes || []).forEach((acao, idx) => {
      checkPage(18);

      const isConcluida = acao.status === 'concluida';
      const isEmAndamento = acao.status === 'em_andamento';
      const rowH = 16;

      // Row background
      if (isConcluida) doc.setFillColor(240, 253, 244);
      else if (isEmAndamento) doc.setFillColor(239, 246, 255);
      else doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(ML, y, CW, rowH, 1.5, 1.5, 'FD');

      // Checkbox square
      if (isConcluida) {
        doc.setFillColor(34, 197, 94);
        doc.roundedRect(ML + 3, y + 4.5, 7, 7, 1, 1, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(255, 255, 255);
        doc.text('v', ML + 5.5, y + 10);
      } else if (isEmAndamento) {
        doc.setFillColor(219, 234, 254);
        doc.setDrawColor(59, 130, 246);
        doc.roundedRect(ML + 3, y + 4.5, 7, 7, 1, 1, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(59, 130, 246);
        doc.text('~', ML + 5, y + 10);
      } else {
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.roundedRect(ML + 3, y + 4.5, 7, 7, 1, 1, 'FD');
      }

      // Index number
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(`#${idx + 1}`, ML + 12, y + 9);

      // Description (truncate to fit)
      const descMaxW = CW - 75;
      const descFull = acao.descricao || '';
      const descLines = doc.splitTextToSize(descFull, descMaxW);
      doc.setFont('helvetica', isConcluida ? 'normal' : 'bold');
      doc.setFontSize(9);
      doc.setTextColor(isConcluida ? 100 : 30, isConcluida ? 116 : 41, isConcluida ? 139 : 55);
      doc.text(descLines[0] || '', ML + 20, y + 8);

      // Meta info (prazo + responsavel)
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      let metaX = ML + 20;
      if (acao.prazo) { doc.text(`Prazo: ${acao.prazo}`, metaX, y + 13); metaX += 38; }
      if (acao.responsavel) { doc.text(`Resp.: ${acao.responsavel}`, metaX, y + 13); }

      // Status badge
      const badgeColors = { concluida: [34, 197, 94], em_andamento: [59, 130, 246], pendente: [245, 158, 11] };
      const bColor = badgeColors[acao.status] || [148, 163, 184];
      doc.setFillColor(bColor[0], bColor[1], bColor[2]);
      doc.roundedRect(PW - MR - 28, y + 4, 26, 8, 1.5, 1.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(255, 255, 255);
      doc.text(ACAO_STATUS_LABELS[acao.status] || '', PW - MR - 15, y + 9, { align: 'center' });

      y += rowH + 2;
    });
  }

  y += 6;

  // ─── COACHING IA ─────────────────────────────────────
  checkPage(20);
  sectionHeader('SUGESTOES DE COACHING (INTELIGENCIA ARTIFICIAL)', 109, 40, 217);

  if (plan.coachingSuggestions) {
    const coachLines = doc.splitTextToSize(plan.coachingSuggestions, CW - 10);
    let coachIdx = 0;
    while (coachIdx < coachLines.length) {
      const availH = PH - 18 - y;
      const linesPerPage = Math.floor(availH / 5.5);
      const chunk = coachLines.slice(coachIdx, coachIdx + linesPerPage);
      const chunkH = chunk.length * 5.5 + 10;

      doc.setFillColor(250, 245, 255);
      doc.setDrawColor(233, 213, 255);
      doc.roundedRect(ML, y, CW, chunkH, 2, 2, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(59, 7, 100);
      doc.text(chunk, ML + 5, y + 8);

      y += chunkH + 4;
      coachIdx += linesPerPage;
      if (coachIdx < coachLines.length) { doc.addPage(); y = 20; }
    }
  } else {
    checkPage(14);
    doc.setFillColor(250, 245, 255);
    doc.setDrawColor(233, 213, 255);
    doc.roundedRect(ML, y, CW, 12, 2, 2, 'FD');
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(147, 114, 200);
    doc.text('Sugestoes de coaching nao geradas para este plano.', ML + 5, y + 8);
    y += 16;
  }

  y += 6;

  // ─── ACOMPANHAMENTOS ─────────────────────────────────
  checkPage(20);
  const acompanhamentos = [...(plan.acompanhamentos || [])].sort(
    (a, b) => new Date(b.data) - new Date(a.data)
  );
  sectionHeader(`HISTORICO DE ACOMPANHAMENTOS  (${acompanhamentos.length} registro(s))`, 3, 105, 161);

  if (acompanhamentos.length === 0) {
    checkPage(14);
    doc.setFillColor(240, 249, 255);
    doc.setDrawColor(186, 230, 253);
    doc.roundedRect(ML, y, CW, 12, 2, 2, 'FD');
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    doc.text('Nenhum acompanhamento registrado neste plano.', ML + 5, y + 8);
    y += 16;
  } else {
    acompanhamentos.forEach((nota, idx) => {
      const notaLines = doc.splitTextToSize(nota.nota || '', CW - 12);
      const cardH = notaLines.length * 5.5 + 16;
      checkPage(cardH + 4);

      // Card background (alternating)
      doc.setFillColor(idx % 2 === 0 ? 240 : 248, idx % 2 === 0 ? 249 : 252, idx % 2 === 0 ? 255 : 255);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(ML, y, CW, cardH, 2, 2, 'FD');

      // Left accent line
      doc.setFillColor(56, 189, 248);
      doc.rect(ML, y, 3, cardH, 'F');

      // Timeline dot
      doc.setFillColor(56, 189, 248);
      doc.circle(ML + 3, y + 8, 2.5, 'F');
      doc.setFillColor(255, 255, 255);
      doc.circle(ML + 3, y + 8, 1, 'F');

      // Author name
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(nota.autorNome || 'Sistema', ML + 8, y + 8);

      // Date
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(safeDateFormat(nota.data, "dd/MM/yyyy 'as' HH:mm"), PW - MR - 2, y + 8, { align: 'right' });

      // Divider
      doc.setDrawColor(226, 232, 240);
      doc.line(ML + 4, y + 11, ML + CW - 4, y + 11);

      // Content
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);
      doc.text(notaLines, ML + 6, y + 17);

      y += cardH + 3;
    });
  }

  // ─── FOOTER (all pages) ──────────────────────────────
  const totalPages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFillColor(238, 242, 255);
    doc.rect(0, PH - 12, PW, 12, 'F');
    doc.setDrawColor(199, 210, 254);
    doc.line(0, PH - 12, PW, PH - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(99, 102, 241);
    doc.text(
      `Plano de Acao | ${insightReport.analysisSubjectName} | ${insightReport.period || ''}`,
      ML, PH - 5
    );
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Pagina ${p} de ${totalPages}  |  Gerado em ${format(new Date(), 'dd/MM/yyyy HH:mm', { locale: ptBR })}`,
      PW - MR, PH - 5, { align: 'right' }
    );
  }

  // Save
  const slug = (insightReport.analysisSubjectName || 'vendedor')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-').toLowerCase();
  doc.save(`plano-acao-${slug}-${insightReport.period || 'sem-periodo'}.pdf`);
}

export default function ActionPlanPDFExport({ plan, insightReport }) {
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    if (!plan || !insightReport) return;
    setLoading(true);
    try {
      generatePDF(plan, insightReport);
    } catch (e) {
      console.error('Erro ao gerar PDF:', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={handleExport}
      disabled={loading}
      className="h-7 text-xs border-indigo-200 text-indigo-700 hover:bg-indigo-50 gap-1"
    >
      {loading
        ? <Loader2 className="w-3 h-3 animate-spin" />
        : <FileDown className="w-3 h-3" />
      }
      {loading ? 'Gerando...' : 'Exportar PDF'}
    </Button>
  );
}