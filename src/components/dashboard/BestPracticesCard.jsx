import React from 'react';
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { HelpCircle, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

const BestPracticesCard = () => {
  return (
    <motion.div
      whileHover={{ y: -5, boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)" }}
      className="w-full"
    >
      <Card className="overflow-hidden border-l-4 border-green-500 bg-white shadow-md transition-all duration-200">
        <CardContent className="p-5">
          <div className="flex gap-4 items-start">
            <div className="bg-green-100 p-3 rounded-full text-green-600 flex-shrink-0">
              <HelpCircle size={24} />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-2">Boas Práticas da Execução</h3>
              <p className="text-slate-600 text-sm">
                Consulte os critérios ideais da Fotografia de Sucesso para garantir uma execução perfeita em cada avaliação.
              </p>
            </div>
          </div>
        </CardContent>
        <CardFooter className="bg-slate-50 px-5 py-3 flex justify-end">
          <Button 
            asChild
            className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2 shadow-sm transition-all"
          >
            <Link to={createPageUrl("BoasPraticas")}>
              <span>Acessar</span>
              <ArrowRight size={16} />
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
};

export default BestPracticesCard;