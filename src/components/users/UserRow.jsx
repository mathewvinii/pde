import React from 'react';

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Edit, Mail, Shield, Briefcase, Building2, CheckCircle2, XCircle, Clock } from 'lucide-react';

const STATUS_CONFIG = {
  active: { label: 'Ativo', classes: 'bg-green-50 text-green-700 border-green-200', dot: 'bg-green-500' },
  inactive: { label: 'Inativo', classes: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500' },
  pending_invitation: { label: 'Pendente', classes: 'bg-yellow-50 text-yellow-700 border-yellow-200', dot: 'bg-yellow-500' },
};

function getStatusCfg(status) {
  return STATUS_CONFIG[status] || { label: status || 'N/A', classes: 'bg-slate-50 text-slate-600 border-slate-200', dot: 'bg-slate-400' };
}

function getUserRevendasNames(user, revendas) {
  if (!revendas || !Array.isArray(revendas) || revendas.length === 0) return 'Nenhuma';
  const ids = user.revendaIds?.length ? user.revendaIds : (user.revendaId ? [user.revendaId] : []);
  if (!ids.length) return 'Nenhuma';
  const names = ids.map(id => revendas.find(r => r.id === id)?.name).filter(Boolean);
  return names.length ? names.join(', ') : 'Nenhuma';
}

function UserAvatar({ user }) {
  const initials = ((user?.apelido || user?.full_name) || 'U').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <Avatar className="h-9 w-9 border border-slate-200 flex-shrink-0">
      <AvatarImage src={user.avatarUrl || ''} alt={user.full_name} />
      <AvatarFallback className="bg-gradient-to-br from-purple-500 to-indigo-600 text-white text-xs font-bold">
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}

export default function UserRow({ user, revendas, onEdit, isMobile }) {
  const statusCfg = getStatusCfg(user.status);
  const revendasNomes = getUserRevendasNames(user, revendas);
  const displayName = (user?.apelido || user?.full_name) || 'Nome não informado';

  if (isMobile) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        {/* Header row */}
        <div className="flex items-center gap-3 mb-3">
          <UserAvatar user={user} />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-slate-800 text-sm truncate">{displayName}</p>
            <p className="text-xs text-slate-400 truncate flex items-center gap-1 mt-0.5">
              <Mail className="w-3 h-3 flex-shrink-0" />
              {user.email || 'E-mail não informado'}
            </p>
          </div>
          <Badge className={`${statusCfg.classes} border text-xs font-medium flex-shrink-0 flex items-center gap-1.5`}>
            <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
            {statusCfg.label}
          </Badge>
        </div>

        {/* Details */}
        <div className="grid grid-cols-2 gap-2 text-xs mb-3">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Shield className="w-3.5 h-3.5 flex-shrink-0 text-purple-400" />
            <span className="truncate">{user.tipo_usuario || 'N/A'}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-500">
            <Briefcase className="w-3.5 h-3.5 flex-shrink-0 text-indigo-400" />
            <span className="truncate">{user.cargo || 'N/A'}</span>
          </div>
          <div className="col-span-2 flex items-center gap-1.5 text-slate-500">
            <Building2 className="w-3.5 h-3.5 flex-shrink-0 text-teal-400" />
            <span className="truncate">{revendasNomes}</span>
          </div>
        </div>

        {/* Action */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => onEdit(user)}
          className="w-full rounded-xl border-purple-200 text-purple-600 hover:bg-purple-50 hover:text-purple-700 gap-2 h-8"
        >
          <Edit size={13} />
          Editar
        </Button>
      </div>
    );
  }

  // Desktop row
  return (
    <tr className="hover:bg-slate-50 transition-colors">
      {/* Usuário */}
      <td className="px-5 py-3.5">
        <div className="flex items-center gap-3">
          <UserAvatar user={user} />
          <div className="min-w-0">
            <p className="font-semibold text-slate-800 text-sm truncate">{displayName}</p>
            <p className="text-xs text-slate-400 truncate">{user.email || '—'}</p>
          </div>
        </div>
      </td>

      {/* Tipo / Cargo */}
      <td className="px-5 py-3.5">
        <p className="text-sm text-slate-700">{user.tipo_usuario || '—'}</p>
        <p className="text-xs text-slate-400">{user.cargo || '—'}</p>
      </td>

      {/* Revendas */}
      <td className="px-5 py-3.5 max-w-[200px]">
        <p className="text-sm text-slate-600 truncate" title={revendasNomes}>{revendasNomes}</p>
      </td>

      {/* Status */}
      <td className="px-5 py-3.5">
        <Badge className={`${statusCfg.classes} border text-xs font-medium flex items-center gap-1.5 w-fit`}>
          <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
          {statusCfg.label}
        </Badge>
      </td>

      {/* Ações */}
      <td className="px-5 py-3.5 text-right">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onEdit(user)}
          className="text-purple-600 hover:text-purple-700 hover:bg-purple-50 rounded-xl gap-1.5 h-8"
        >
          <Edit size={14} />
          Editar
        </Button>
      </td>
    </tr>
  );
}