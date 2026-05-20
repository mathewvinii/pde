import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { User } from '@/entities/User';
import { useToast } from '@/components/ui/use-toast';
import { KeyRound, ShieldAlert, Loader2, Save } from 'lucide-react';
import { motion } from 'framer-motion';

export default function AlterarSenha() {
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    if (novaSenha !== confirmarNovaSenha) {
      toast({
        title: "Erro de Validação",
        description: "A nova senha e a confirmação não correspondem.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    if (novaSenha.length < 6) {
      toast({
        title: "Erro de Validação",
        description: "A nova senha deve ter pelo menos 6 caracteres.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    try {
      const currentUser = await User.me();
      
      // Se o usuário não tiver uma senha antiga definida, não validamos a senha atual.
      // Se tiver, a senha atual deve corresponder.
      if (currentUser.senha && currentUser.senha !== senhaAtual) {
        toast({
          title: "Erro de Autenticação",
          description: "A senha atual está incorreta.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }
      
      await User.updateMyUserData({ senha: novaSenha });

      toast({
        title: "Sucesso!",
        description: "Sua senha foi alterada com sucesso.",
        variant: "success",
      });

      // Limpar campos após o sucesso
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmarNovaSenha('');

    } catch (error) {
      console.error("Erro ao alterar senha:", error);
      toast({
        title: "Erro Inesperado",
        description: "Não foi possível alterar sua senha. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex justify-center items-center p-4 md:p-6"
    >
      <Card className="w-full max-w-lg shadow-2xl bg-white rounded-2xl border-t-4 border-green-600">
        <CardHeader className="text-center">
          <div className="mx-auto bg-green-100 p-3 rounded-full w-fit mb-4">
            <KeyRound className="h-8 w-8 text-green-700" />
          </div>
          <CardTitle className="text-2xl font-bold text-slate-800">Alterar Senha</CardTitle>
          <CardDescription className="text-slate-500">
            Para sua segurança, escolha uma senha forte e não a compartilhe.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleUpdatePassword}>
          <CardContent className="space-y-6 p-6">
            <div className="space-y-2">
              <Label htmlFor="senha_atual" className="font-medium text-slate-700">Senha Atual</Label>
              <Input
                id="senha_atual"
                type="password"
                value={senhaAtual}
                onChange={(e) => setSenhaAtual(e.target.value)}
                placeholder="Digite sua senha atual (se houver)"
                className="bg-slate-50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nova_senha" className="font-medium text-slate-700">Nova Senha</Label>
              <Input
                id="nova_senha"
                type="password"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                placeholder="Pelo menos 6 caracteres"
                required
                className="bg-slate-50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmar_nova_senha" className="font-medium text-slate-700">Confirmar Nova Senha</Label>
              <Input
                id="confirmar_nova_senha"
                type="password"
                value={confirmarNovaSenha}
                onChange={(e) => setConfirmarNovaSenha(e.target.value)}
                placeholder="Repita a nova senha"
                required
                className="bg-slate-50"
              />
            </div>
             <div className="flex items-start space-x-3 bg-yellow-50 text-yellow-800 p-3 rounded-lg border border-yellow-200">
                <ShieldAlert className="h-5 w-5 mt-0.5 flex-shrink-0" />
                <p className="text-xs">
                  Esta senha não é utilizada para o login principal do aplicativo, que é feito via Google. Ela serve para propósitos específicos definidos pela sua organização.
                </p>
            </div>
          </CardContent>
          <CardFooter>
            <Button 
              type="submit" 
              className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 text-base rounded-lg shadow-md transition-all duration-300 transform hover:-translate-y-1" 
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Atualizando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-5 w-5" />
                  Atualizar Senha
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </motion.div>
  );
}