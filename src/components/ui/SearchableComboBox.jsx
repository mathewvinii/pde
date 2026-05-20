
import React, { useState, useRef, useEffect } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function SearchableComboBox({
  options = [],
  value,
  onValueChange,
  placeholder = "Selecione...",
  searchPlaceholder = "Digite para pesquisar...",
  className,
  disabled = false
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  // Estados para controle de mobile touch
  const [isMobile, setIsMobile] = useState(false);
  const [touchStartY, setTouchStartY] = useState(0);
  const [touchStartTime, setTouchStartTime] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);
  const [canSelect, setCanSelect] = useState(true);

  // Detectar se é mobile na inicialização
  useEffect(() => {
    const checkIfMobile = () => {
      return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || 
             (window.innerWidth <= 768 && 'ontouchstart' in window);
    };
    setIsMobile(checkIfMobile());
  }, []);

  // Filtrar opções baseado no termo de busca
  const filteredOptions = options.filter(option =>
    option.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (option.subtitle && option.subtitle.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Encontrar opção selecionada
  const selectedOption = options.find(option => option.value === value);

  // Fechar dropdown ao clicar fora
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm('');
        setIsScrolling(false);
        setCanSelect(true);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen(!isOpen);
    setIsScrolling(false);
    setCanSelect(true);
    
    if (!isOpen && !isMobile) {
      // Só foca o input automaticamente em desktop
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleSelect = (option) => {
    if (!canSelect || isScrolling) {
      return;
    }
    
    onValueChange(option.value);
    setIsOpen(false);
    setSearchTerm('');
    setIsScrolling(false);
    setCanSelect(true);
  };

  const handleTouchStart = (e, option) => {
    if (!isMobile) return;
    
    setTouchStartY(e.touches[0].clientY);
    setTouchStartTime(Date.now());
    setIsScrolling(false);
    
    // Pequeno delay para garantir que não é um scroll
    setTimeout(() => {
      setCanSelect(true);
    }, 50);
  };

  const handleTouchMove = (e) => {
    if (!isMobile) return;
    
    const currentY = e.touches[0].clientY;
    const deltaY = Math.abs(currentY - touchStartY);
    
    // Se mover mais de 8px, considera scroll
    if (deltaY > 8) {
      setIsScrolling(true);
      setCanSelect(false);
    }
  };

  const handleTouchEnd = (e, option) => {
    if (!isMobile) return;
    
    const touchDuration = Date.now() - touchStartTime;
    const deltaY = Math.abs(e.changedTouches[0].clientY - touchStartY);
    
    // Só seleciona se:
    // 1. Não houve movimento significativo (< 8px)
    // 2. A duração do toque foi curta (< 200ms) 
    // 3. Não está em modo de scroll
    if (deltaY < 8 && touchDuration < 200 && !isScrolling && canSelect) {
      e.preventDefault();
      e.stopPropagation();
      handleSelect(option);
    }
    
    // Reset states após um pequeno delay
    setTimeout(() => {
      if (deltaY >= 8) { // Se houve scroll, aguarda mais tempo antes de permitir seleção
        setTimeout(() => {
          setIsScrolling(false);
          setCanSelect(true);
        }, 200);
      } else {
        setIsScrolling(false);
        setCanSelect(true);
      }
    }, 50);
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <Button
        type="button"
        variant="outline"
        className="w-full justify-between h-10 px-3"
        onClick={handleToggle}
        disabled={disabled}
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className={cn("h-4 w-4 transition-transform", isOpen && "transform rotate-180")} />
      </Button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-60 overflow-hidden rounded-md border bg-white shadow-lg">
          <div className="p-2 border-b bg-white sticky top-0 z-10">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
              <Input
                ref={inputRef}
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
                // Defina como readOnly no mobile para evitar que o teclado abra automaticamente
                readOnly={isMobile}
                // Ao clicar, remova o readOnly e foque o input para abrir o teclado
                onClick={isMobile ? (e) => {
                  const target = e.currentTarget;
                  if (target.readOnly) {
                    target.readOnly = false;
                    target.focus();
                  }
                } : undefined}
                // Quando o foco é perdido no mobile, torna readOnly novamente
                onBlur={isMobile ? (e) => {
                    e.currentTarget.readOnly = true;
                } : undefined}
              />
            </div>
          </div>
          
          <div 
            ref={dropdownRef}
            className="max-h-48 overflow-y-auto"
            style={{
              WebkitOverflowScrolling: 'touch',
              overscrollBehavior: 'contain',
              touchAction: 'pan-y'
            }}
            onTouchMove={handleTouchMove}
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <div
                  key={option.value}
                  className={cn(
                    "px-3 py-3 cursor-pointer border-b last:border-b-0 transition-colors select-none",
                    "hover:bg-gray-100 active:bg-gray-200",
                    !canSelect && "pointer-events-none"
                  )}
                  onClick={() => {
                    // Desktop: clique normal
                    if (!isMobile) {
                      handleSelect(option);
                    }
                  }}
                  onTouchStart={(e) => handleTouchStart(e, option)}
                  onTouchEnd={(e) => handleTouchEnd(e, option)}
                  style={{
                    minHeight: '44px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    userSelect: 'none',
                    WebkitUserSelect: 'none',
                    msUserSelect: 'none'
                  }}
                >
                  <div className="font-medium text-sm leading-tight">{option.label}</div>
                  {option.subtitle && (
                    <div className="text-xs text-gray-500 mt-1 leading-tight">{option.subtitle}</div>
                  )}
                </div>
              ))
            ) : (
              <div className="px-3 py-8 text-center text-gray-500">
                <div className="text-sm">Nenhum item encontrado</div>
                {searchTerm && (
                  <div className="text-xs mt-1">
                    Tente pesquisar por "{searchTerm.slice(0, 20)}{searchTerm.length > 20 ? '...' : ''}"
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
