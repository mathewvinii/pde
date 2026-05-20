import React, { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { ChevronDown, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SearchableInput({ 
  options = [], 
  value, 
  onValueChange, 
  placeholder = "Digite para pesquisar...", 
  className = "" 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const inputRef = useRef(null);
  const listRef = useRef(null);

  // Encontrar o item selecionado
  const selectedOption = options.find(option => option.value === value);
  
  // Filtrar opções baseado no termo de pesquisa
  const filteredOptions = options.filter(option =>
    option.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Atualizar o texto de pesquisa quando um item for selecionado
  useEffect(() => {
    if (selectedOption && !isOpen) {
      setSearchTerm(selectedOption.label);
    }
  }, [selectedOption, isOpen]);

  // Fechar a lista quando clicar fora
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (inputRef.current && !inputRef.current.contains(event.target) &&
          listRef.current && !listRef.current.contains(event.target)) {
        setIsOpen(false);
        // Restaurar o texto se nenhum item foi selecionado
        if (selectedOption) {
          setSearchTerm(selectedOption.label);
        } else {
          setSearchTerm('');
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [selectedOption]);

  const handleInputChange = (e) => {
    const newValue = e.target.value;
    setSearchTerm(newValue);
    setIsOpen(true);
    
    // Se o campo estiver vazio, limpar a seleção
    if (!newValue) {
      onValueChange(null);
    }
  };

  const handleInputFocus = () => {
    setIsOpen(true);
    setSearchTerm(''); // Limpar para mostrar todas as opções
  };

  const handleOptionSelect = (option) => {
    onValueChange(option.value);
    setSearchTerm(option.label);
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const handleClear = () => {
    onValueChange(null);
    setSearchTerm('');
    setIsOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div className="relative">
      <div className="relative">
        <Input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          placeholder={placeholder}
          className={cn("pr-16", className)}
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {value && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 hover:bg-gray-100 rounded"
            >
              <X className="h-3 w-3 text-gray-400" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <ChevronDown className={cn("h-4 w-4 text-gray-400 transition-transform", isOpen && "rotate-180")} />
          </button>
        </div>
      </div>

      {isOpen && filteredOptions.length > 0 && (
        <div
          ref={listRef}
          className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto"
        >
          {filteredOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => handleOptionSelect(option)}
              className={cn(
                "w-full text-left px-3 py-2 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none",
                value === option.value && "bg-blue-50 text-blue-700"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      {isOpen && filteredOptions.length === 0 && searchTerm && (
        <div
          ref={listRef}
          className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg"
        >
          <div className="px-3 py-2 text-gray-500 text-sm">
            Nenhum resultado encontrado
          </div>
        </div>
      )}
    </div>
  );
}