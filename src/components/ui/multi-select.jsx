import React, { useState, useRef } from 'react';
import { X, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Command, CommandGroup, CommandItem, CommandList, CommandInput } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const MultiSelect = ({
  options = [],
  value = [],
  onChange,
  className,
  placeholder = "Selecione...",
  maxCount,
}) => {
  const [open, setOpen] = useState(false);
  const inputRef = useRef(null);

  const selected = Array.isArray(value) ? value : [];

  const handleSelect = (option) => {
    if (!selected.find(s => s.value === option.value)) {
      onChange?.([...selected, option]);
    }
  };

  const handleDeselect = (option) => {
    onChange?.(selected.filter(s => s.value !== option.value));
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between h-auto min-h-10 py-1.5 px-3", className)}
          onClick={() => setOpen(!open)}
        >
          <div className="flex flex-wrap gap-1.5 items-center">
            {selected.length > 0 ? (
              selected.slice(0, maxCount || selected.length).map((item) => (
                <Badge
                  key={item.value}
                  variant="secondary"
                  className="py-0.5 px-1.5 rounded-sm bg-slate-100 text-slate-700 border-slate-200"
                >
                  {item.label}
                  <button
                    type="button"
                    className="ml-1 rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeselect(item);
                    }}
                  >
                    <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                  </button>
                </Badge>
              ))
            ) : (
              <span className="text-muted-foreground text-sm font-normal">{placeholder}</span>
            )}
            {maxCount && selected.length > maxCount && (
              <Badge variant="secondary" className="py-0.5 px-1.5 rounded-sm bg-slate-100 text-slate-700 border-slate-200">
                +{selected.length - maxCount} mais
              </Badge>
            )}
          </div>
          <ChevronDown className="h-4 w-4 ml-2 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command ref={inputRef}>
          <CommandInput placeholder="Buscar opções..." />
          <CommandList>
            <CommandGroup>
              {options.map((option) => {
                const isSelected = selected.some(s => s.value === option.value);
                return (
                  <CommandItem
                    key={option.value}
                    value={option.label}
                    onSelect={() => {
                      if (isSelected) handleDeselect(option);
                      else handleSelect(option);
                    }}
                    className={cn("cursor-pointer", isSelected ? "bg-slate-100 font-medium" : "hover:bg-slate-50")}
                  >
                    {option.label}
                  </CommandItem>
                );
              })}
              {options.length === 0 && (
                <CommandItem disabled className="text-center text-muted-foreground py-4">
                  Nenhuma opção encontrada.
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

export { MultiSelect };