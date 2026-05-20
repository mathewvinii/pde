import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { Download, Image, FileText, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { format } from 'date-fns';

export default function DashboardExporter({ 
  targetSelector, 
  fileName = 'dashboard',
  title = 'Dashboard'
}) {
  const [exporting, setExporting] = useState(false);
  const [exportType, setExportType] = useState(null);
  const { toast } = useToast();

  const loadHtml2Canvas = () => {
    return new Promise((resolve, reject) => {
      if (window.html2canvas) {
        resolve(window.html2canvas);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js';
      script.onload = () => resolve(window.html2canvas);
      script.onerror = () => reject(new Error('Falha ao carregar html2canvas'));
      document.head.appendChild(script);
    });
  };

  const loadJsPDF = () => {
    return new Promise((resolve, reject) => {
      if (window.jspdf) {
        resolve(window.jspdf);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/jspdf@2.5.1/dist/jspdf.umd.min.js';
      script.onload = () => resolve(window.jspdf);
      script.onerror = () => reject(new Error('Falha ao carregar jsPDF'));
      document.head.appendChild(script);
    });
  };

  const captureElement = async () => {
    const element = document.querySelector(targetSelector);
    if (!element) {
      throw new Error('Elemento não encontrado');
    }

    const html2canvas = await loadHtml2Canvas();
    
    // Clonar e preparar elemento
    const clone = element.cloneNode(true);
    clone.style.position = 'absolute';
    clone.style.top = '-9999px';
    clone.style.left = '-9999px';
    clone.style.width = element.offsetWidth + 'px';
    clone.style.backgroundColor = '#ffffff';
    clone.style.padding = '20px';
    
    // Expandir scroll areas
    const scrollAreas = clone.querySelectorAll('[data-radix-scroll-area-viewport]');
    scrollAreas.forEach(area => {
      area.style.height = 'auto';
      area.style.maxHeight = 'none';
      area.style.overflow = 'visible';
    });

    document.body.appendChild(clone);
    await new Promise(resolve => setTimeout(resolve, 100));

    const canvas = await html2canvas(clone, {
      width: clone.offsetWidth,
      height: clone.scrollHeight,
      useCORS: true,
      allowTaint: true,
      scale: 2,
      backgroundColor: '#ffffff',
      logging: false
    });

    document.body.removeChild(clone);
    return canvas;
  };

  const exportAsPNG = async () => {
    setExporting(true);
    setExportType('png');
    
    try {
      const canvas = await captureElement();
      const dateStr = format(new Date(), 'yyyy-MM-dd_HH-mm');
      const fullFileName = `${fileName}_${dateStr}.png`;

      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fullFileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        toast({ title: 'Exportação concluída', description: `Arquivo salvo: ${fullFileName}` });
      }, 'image/png');
    } catch (error) {
      console.error('Erro ao exportar PNG:', error);
      toast({ title: 'Erro', description: 'Não foi possível exportar como imagem.', variant: 'destructive' });
    } finally {
      setExporting(false);
      setExportType(null);
    }
  };

  const exportAsPDF = async () => {
    setExporting(true);
    setExportType('pdf');
    
    try {
      const canvas = await captureElement();
      const jspdfLib = await loadJsPDF();
      const { jsPDF } = jspdfLib;

      const imgData = canvas.toDataURL('image/png');
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;

      // Calcular dimensões do PDF (A4)
      const pdfWidth = 210;
      const pdfHeight = (imgHeight * pdfWidth) / imgWidth;

      const pdf = new jsPDF({
        orientation: pdfHeight > 297 ? 'portrait' : 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Adicionar título
      pdf.setFontSize(16);
      pdf.text(title, 15, 15);
      pdf.setFontSize(10);
      pdf.text(`Gerado em: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 15, 22);

      // Adicionar imagem
      const startY = 30;
      const maxHeight = 250;
      const scaledHeight = Math.min(pdfHeight, maxHeight);
      const scaledWidth = (scaledHeight * imgWidth) / imgHeight;

      pdf.addImage(imgData, 'PNG', 15, startY, Math.min(scaledWidth, 180), scaledHeight);

      const dateStr = format(new Date(), 'yyyy-MM-dd_HH-mm');
      const fullFileName = `${fileName}_${dateStr}.pdf`;
      pdf.save(fullFileName);

      toast({ title: 'Exportação concluída', description: `Arquivo salvo: ${fullFileName}` });
    } catch (error) {
      console.error('Erro ao exportar PDF:', error);
      toast({ title: 'Erro', description: 'Não foi possível exportar como PDF.', variant: 'destructive' });
    } finally {
      setExporting(false);
      setExportType(null);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={exporting}>
          {exporting ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Download className="w-4 h-4 mr-2" />
          )}
          {exporting ? 'Exportando...' : 'Exportar'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={exportAsPNG} disabled={exporting}>
          <Image className="w-4 h-4 mr-2" />
          Exportar como PNG
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportAsPDF} disabled={exporting}>
          <FileText className="w-4 h-4 mr-2" />
          Exportar como PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}