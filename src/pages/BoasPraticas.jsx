import React from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Award, CheckCircle, Target, Search, Eye, Handshake } from 'lucide-react';
import { motion } from 'framer-motion';

const PracticeSection = ({ icon, title, children }) => (
  <AccordionItem value={title} className="bg-white border-b border-slate-200 rounded-lg shadow-sm mb-4 transition-all hover:shadow-md">
    <AccordionTrigger className="px-6 py-4 text-lg font-semibold text-slate-800 hover:no-underline">
      <div className="flex items-center gap-4">
        {icon}
        <span>{title}</span>
      </div>
    </AccordionTrigger>
    <AccordionContent className="px-6 pt-0 pb-6">
      <div className="prose prose-slate max-w-none text-slate-600">
        {children}
      </div>
    </AccordionContent>
  </AccordionItem>
);

export default function BoasPraticas() {
  return (
    <motion.div 
      className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <header className="text-center mb-10">
        <h1 className="text-4xl font-bold text-slate-800">Guia de Execução Perfeita</h1>
        <p className="mt-2 text-lg text-slate-500">
          Consulte as diretrizes abaixo para garantir a excelência em cada avaliação.
        </p>
      </header>

      <Accordion type="multiple" defaultValue={["Fotografia de Sucesso (Padrão Heineken)"]} className="w-full space-y-2">
        <PracticeSection
          icon={<Award className="w-6 h-6 text-green-500" />}
          title="Fotografia de Sucesso (Padrão Heineken)"
        >
          <p>
            A Fotografia de Sucesso representa a execução ideal no ponto de venda. Seguir estes critérios garante que a marca seja apresentada da melhor forma possível, impulsionando as vendas e a percepção do consumidor.
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-4">
            <li><strong>PRESENÇA:</strong> Garanta que todo o portfólio obrigatório para o canal esteja disponível e visível. Evite rupturas.</li>
            <li><strong>POSICIONAMENTO:</strong> Nossos produtos devem ocupar os pontos mais nobres e de maior fluxo, como pontas de gôndola e prateleiras na altura dos olhos.</li>
            <li><strong>VISIBILIDADE:</strong> Os materiais de merchandising devem estar em perfeito estado, limpos e posicionados para máximo impacto visual.</li>
            <li><strong>PREÇO:</strong> A precificação deve estar correta, clara e visível para o consumidor, alinhada com a estratégia da revenda.</li>
          </ul>
        </PracticeSection>
        
        <PracticeSection
          icon={<Target className="w-6 h-6 text-indigo-500" />}
          title="Execução Estratégica (4 P's)"
        >
          <p>
            Para os formulários de Rota Estratégica, o foco é a análise detalhada dos 4 pilares. A precisão dos dados coletados aqui é fundamental para a tomada de decisão.
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-4">
            <li><strong>Fidelidade à Pergunta:</strong> Responda exatamente o que a pergunta do formulário solicita. Se a pergunta é sobre SKU's obrigatórios, foque neles.</li>
            <li><strong>Evidência Fotográfica:</strong> Uma boa foto vale mais que mil palavras. Capture imagens claras que comprovem sua resposta (ex: prateleira vazia para ruptura, etiqueta de preço correta).</li>
            <li><strong>Seja Específico nas Respostas:</strong> Em campos de texto, forneça detalhes. Em vez de "sim", prefira "Sim, 3 dos 5 SKUs estão disponíveis".</li>
            <li><strong>Consistência é Chave:</strong> Mantenha o mesmo padrão de avaliação em todos os clientes para que os dados sejam comparáveis.</li>
          </ul>
        </PracticeSection>

        <PracticeSection
          icon={<Search className="w-6 h-6 text-amber-500" />}
          title="Pesquisa de Preço"
        >
          <p>
            A coleta de preços deve ser precisa e contextualizada para que a análise de competitividade seja assertiva.
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-4">
            <li><strong>Preço Exato:</strong> Registre o preço de venda ao consumidor final que está na etiqueta, sem arredondamentos ou suposições.</li>
            <li><strong>Foto do Preço:</strong> A foto deve enquadrar claramente o produto e sua etiqueta de preço. Se possível, mostre o nome do produto na etiqueta.</li>
            <li><strong>Produtos Concorrentes:</strong> Ao pesquisar concorrentes, certifique-se de registrar o produto, volume e embalagem corretos (ex: Skol Pilsen 350ml Lata).</li>
            <li><strong>Promoções:</strong> Se houver uma promoção (ex: "Leve 3, Pague 2"), registre o preço unitário regular e descreva a promoção no campo de observações.</li>
          </ul>
        </PracticeSection>

        <PracticeSection
          icon={<Eye className="w-6 h-6 text-sky-500" />}
          title="Análise de Visibilidade (Concorrência)"
        >
          <p>
            Observar a visibilidade da concorrência nos ajuda a entender suas estratégias e a identificar oportunidades.
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-4">
            <li><strong>Contexto é Importante:</strong> Tire uma foto panorâmica mostrando onde o material do concorrente está localizado no PDV (ex: entrada da loja, perto do caixa).</li>
            <li><strong>Qualidade da Evidência:</strong> A foto precisa ser nítida e bem iluminada. Evite fotos tremidas, escuras ou com reflexo que impeçam a identificação do material.</li>
            <li><strong>Descrição Detalhada:</strong> No campo de descrição, seja específico. "Geladeira de uma porta da Brahma na entrada" é mais útil do que "Material do concorrente".</li>
            <li><strong>Ações e Ativações:</strong> Fique atento a ações especiais, como promotoras, degustação ou brindes. Registre tudo.</li>
          </ul>
        </PracticeSection>
        
        <PracticeSection
          icon={<Handshake className="w-6 h-6 text-rose-500" />}
          title="Registro de Contratos (Concorrência)"
        >
          <p>
            As informações sobre contratos de exclusividade são valiosas. Seja discreto, mas preciso, ao coletá-las.
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-4">
            <li><strong>Confirmação da Informação:</strong> Sempre que possível, tente confirmar a informação do contrato com o gerente ou dono do estabelecimento.</li>
            <li><strong>Validade do Contrato:</strong> A data de término é a informação mais crucial. Tente obtê-la com a maior precisão possível.</li>
            <li><strong>Tipo de Acordo:</strong> Entenda e registre corretamente o tipo de contrato: é exclusividade de freezer? De todo o portfólio de cervejas? Verba de marketing?</li>
            <li><strong>Evidência Visual:</strong> Se não puder fotografar o contrato, fotografe a consequência dele (ex: um freezer da Ambev cheio de produtos sendo o único no local).</li>
          </ul>
        </PracticeSection>

      </Accordion>
    </motion.div>
  );
}