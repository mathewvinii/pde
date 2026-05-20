import React, { useState, useEffect } from 'react';
import { User } from '@/entities/User';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Edit2, Save, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function UserNicknameManager() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [editingNickname, setEditingNickname] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const userList = await User.list(undefined, 200);
      setUsers(userList || []);
    } catch (error) {
      console.error('Erro ao carregar usuários:', error);
      toast.error('Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (user) => {
    setEditingUserId(user.id);
    setEditingNickname(user.apelido || '');
  };

  const handleSave = async (user) => {
    if (!editingNickname.trim()) {
      toast.error('Apelido não pode estar vazio');
      return;
    }

    try {
      setSaving(true);
      await User.update(user.id, { apelido: editingNickname.trim() });
      setUsers(users.map(u => u.id === user.id ? { ...u, apelido: editingNickname.trim() } : u));
      setEditingUserId(null);
      toast.success(`Apelido atualizado para "${editingNickname.trim()}"`);
    } catch (error) {
      console.error('Erro ao salvar apelido:', error);
      toast.error('Erro ao salvar apelido');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditingUserId(null);
    setEditingNickname('');
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6 flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
          <span className="ml-2 text-slate-500">Carregando usuários...</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Edit2 className="w-5 h-5" />
          Gerenciar Apelidos de Usuários
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-slate-500 mb-4">
          Define o apelido de cada usuário. Este apelido aparecerá nos dashboards e relatórios em vez do nome completo.
        </p>
        <ScrollArea className="h-[400px] border border-slate-200 rounded-lg p-4">
          <div className="space-y-3">
            {users.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhum usuário encontrado</p>
            ) : (
              users.map(user => (
                <div key={user.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900">{user.full_name}</p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                  </div>

                  {editingUserId === user.id ? (
                    <div className="flex items-center gap-2 ml-3">
                      <Input
                        value={editingNickname}
                        onChange={(e) => setEditingNickname(e.target.value)}
                        placeholder="Apelido"
                        className="h-8 text-xs w-24"
                        autoFocus
                      />
                      <Button
                        size="sm"
                        onClick={() => handleSave(user)}
                        disabled={saving}
                        className="h-8 px-2 bg-green-600 hover:bg-green-700"
                      >
                        {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleCancel}
                        className="h-8 px-2"
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 ml-3">
                      <Badge variant={user.apelido ? "default" : "secondary"} className="text-xs">
                        {user.apelido || '(sem apelido)'}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditClick(user)}
                        className="h-8 px-2"
                      >
                        <Edit2 className="w-3 h-3" />
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </ScrollArea>
        <p className="text-xs text-slate-400 mt-4">
          Total: {users.length} usuário(s) | Com apelido: {users.filter(u => u.apelido).length}
        </p>
      </CardContent>
    </Card>
  );
}