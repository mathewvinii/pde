import { createClient } from 'npm:@base44/sdk@0.1.0';
import { jsPDF } from 'npm:jspdf@2.5.1';

const base44 = createClient({
    appId: Deno.env.get('BASE44_APP_ID'),
});

Deno.serve(async (req) => {
    try {
        const authHeader = req.headers.get('Authorization');
        if (!authHeader) {
            return new Response('Unauthorized', { status: 401 });
        }
        const token = authHeader.split(' ')[1];
        base44.auth.setToken(token);

        const { evaluations, filters } = await req.json();

        const doc = new jsPDF();
        
        // Título
        doc.setFontSize(20);
        doc.setTextColor(51, 65, 85);
        doc.text('Relatório de Rotas Diversas', 20, 20);
        
        // Data de geração
        doc.setFontSize(10);
        doc.setTextColor(107, 114, 128);
        doc.text(`Gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`, 20, 30);
        
        // Filtros aplicados
        let yPosition = 40;
        if (Object.values(filters).some(f => f)) {
            doc.setFontSize(12);
            doc.setTextColor(51, 65, 85);
            doc.setFont(undefined, 'bold');
            doc.text('Filtros Aplicados:', 20, yPosition);
            yPosition += 8;
            
            doc.setFont(undefined, 'normal');
            doc.setFontSize(10);
            doc.setTextColor(75, 85, 99);
            
            if (filters.startDate) {
                doc.text(`• Data Inicial: ${new Date(filters.startDate).toLocaleDateString('pt-BR')}`, 25, yPosition);
                yPosition += 5;
            }
            if (filters.endDate) {
                doc.text(`• Data Final: ${new Date(filters.endDate).toLocaleDateString('pt-BR')}`, 25, yPosition);
                yPosition += 5;
            }
            if (filters.formTitle) {
                doc.text(`• Formulário: ${filters.formTitle}`, 25, yPosition);
                yPosition += 5;
            }
            if (filters.evaluatorName) {
                doc.text(`• Avaliador: ${filters.evaluatorName}`, 25, yPosition);
                yPosition += 5;
            }
            if (filters.clientName) {
                doc.text(`• Cliente: ${filters.clientName}`, 25, yPosition);
                yPosition += 5;
            }
            yPosition += 5;
        }
        
        // Resumo
        doc.setFontSize(12);
        doc.setTextColor(51, 65, 85);
        doc.setFont(undefined, 'bold');
        doc.text(`Total de Respostas: ${evaluations.length}`, 20, yPosition);
        yPosition += 15;
        
        // Cabeçalhos da tabela
        doc.setFontSize(9);
        doc.setTextColor(51, 65, 85);
        doc.setFont(undefined, 'bold');
        doc.text('Formulário', 20, yPosition);
        doc.text('Data', 80, yPosition);
        doc.text('Avaliador', 115, yPosition);
        doc.text('Cliente', 155, yPosition);
        doc.text('Score', 190, yPosition);
        yPosition += 5;

        // Linha separadora
        doc.setLineWidth(0.5);
        doc.setDrawColor(200, 200, 200);
        doc.line(20, yPosition, 200, yPosition);
        yPosition += 8;
        
        // Conteúdo da tabela
        doc.setFont(undefined, 'normal');
        doc.setFontSize(8);
        doc.setTextColor(55, 65, 81);
        
        evaluations.forEach((evaluation, index) => {
            if (yPosition > 270) { // Nova página se necessário
                doc.addPage();
                yPosition = 20;
            }
            
            // Dados da avaliação
            const formTitle = evaluation.formTitle || 'N/A';
            const evalDate = evaluation.evaluationDate ? new Date(evaluation.evaluationDate).toLocaleDateString('pt-BR') : 'N/A';
            const evaluatorName = evaluation.evaluatorName || 'N/A';
            const clientName = evaluation.clientName || 'N/A';
            const score = evaluation.score !== undefined && evaluation.score !== null ? `${evaluation.score} pts` : 'N/A';
            
            // Limitar o tamanho do texto para caber nas colunas
            doc.text(formTitle.substring(0, 25), 20, yPosition);
            doc.text(evalDate, 80, yPosition);
            doc.text(evaluatorName.substring(0, 15), 115, yPosition);
            doc.text(clientName.substring(0, 15), 155, yPosition);
            doc.text(score, 190, yPosition);
            
            yPosition += 6;
        });
        
        // Rodapé
        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(107, 114, 128);
            doc.text(`Página ${i} de ${pageCount}`, 170, 285);
            doc.text('Trade Vision - Relatório de Rotas Diversas', 20, 285);
        }

        const pdfBytes = doc.output('arraybuffer');

        return new Response(pdfBytes, {
            status: 200,
            headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': 'attachment; filename=rotas_diversas_relatorio.pdf'
            }
        });
    } catch (error) {
        console.error('Erro ao gerar PDF:', error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
});