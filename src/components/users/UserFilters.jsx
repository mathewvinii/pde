import React from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, RotateCcw } from 'lucide-react';

const UserFilters = ({ filters, onChange, onReset, tiposUsuario, cargos, revendas }) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-700">Filtros</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="text-gray-500 hover:text-gray-800 flex items-center gap-1"
        >
          <RotateCcw size={14} />
          Limpar Filtros
        </Button>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        <div>
          <Input
            placeholder="Nome do usuário"
            value={filters.name}
            onChange={e => onChange('name', e.target.value)}
            className="w-full"
          />
        </div>
        
        <div>
          <Input
            placeholder="E-mail"
            value={filters.email}
            onChange={e => onChange('email', e.target.value)}
            className="w-full"
          />
        </div>
        
        <div>
          <Select value={filters.tipoUsuario} onValueChange={value => onChange('tipoUsuario', value)}>
            <SelectTrigger>
              <SelectValue placeholder="Tipo de Usuário" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Todos</SelectItem>
              {tiposUsuario.map(tipo => (
                <SelectItem key={tipo} value={tipo}>
                  {tipo}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div>
          <Select value={filters.cargo} onValueChange={value => onChange('cargo', value)}>
            <SelectTrigger>
              <SelectValue placeholder="Cargo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Todos</SelectItem>
              {cargos.map(cargo => (
                <SelectItem key={cargo} value={cargo}>
                  {cargo}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div>
          <Select value={filters.revendaId} onValueChange={value => onChange('revendaId', value)}>
            <SelectTrigger>
              <SelectValue placeholder="Revenda" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Todas</SelectItem>
              {revendas.map(revenda => (
                <SelectItem key={revenda.id} value={revenda.id}>
                  {revenda.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div>
          <Select value={filters.status} onValueChange={value => onChange('status', value)}>
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Todos</SelectItem>
              <SelectItem value="active">Ativo</SelectItem>
              <SelectItem value="inactive">Inativo</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
};

export default UserFilters;