import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ClipboardList } from 'lucide-react';
import TarefaFormModal from './TarefaFormModal';
import { User } from '@/entities/User';

export default function CriarTarefaFromEvaluation({ evaluation, variant = 'default' }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const handleOpen = async () => {
    try {
      const user = await User.me();
      setCurrentUser(user);
      setIsModalOpen(true);
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
    }
  };

  if (variant === 'icon') {
    return (
      <>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleOpen}
          title="Criar Tarefa de Follow-up"
          className="h-8 w-8 p-0"
        >
          <ClipboardList className="w-4 h-4 text-purple-600" />
        </Button>
        <TarefaFormModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          evaluation={evaluation}
          currentUser={currentUser}
        />
      </>
    );
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={handleOpen}
        className="gap-2"
      >
        <ClipboardList className="w-4 h-4" />
        Criar Tarefa
      </Button>
      <TarefaFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        evaluation={evaluation}
        currentUser={currentUser}
      />
    </>
  );
}