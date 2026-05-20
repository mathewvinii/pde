import React from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * EmptyState – componente padronizado para telas/widgets sem dados.
 *
 * Props:
 *  icon       – componente de ícone Lucide (ex: FileText)
 *  title      – frase principal (ex: "Nenhum registro encontrado")
 *  description – frase orientativa secundária
 *  action     – { label, onClick, icon? } — botão de ação opcional
 *  className  – classes extras no wrapper
 *  size       – 'sm' | 'md' (default) | 'lg'
 */
export default function EmptyState({
  icon: Icon,
  title = 'Nenhum dado encontrado',
  description,
  action,
  className,
  size = 'md',
}) {
  const sizes = {
    sm: { wrapper: 'py-8 px-4',  iconBox: 'w-10 h-10', icon: 'w-5 h-5', title: 'text-sm',  desc: 'text-xs'  },
    md: { wrapper: 'py-12 px-6', iconBox: 'w-14 h-14', icon: 'w-7 h-7', title: 'text-sm',  desc: 'text-sm'  },
    lg: { wrapper: 'py-16 px-8', iconBox: 'w-20 h-20', icon: 'w-9 h-9', title: 'text-base', desc: 'text-sm' },
  }[size];

  return (
    <div className={cn('flex flex-col items-center justify-center text-center', sizes.wrapper, className)}>
      {Icon && (
        <div className={cn('rounded-2xl bg-slate-100 flex items-center justify-center mb-4', sizes.iconBox)}>
          <Icon className={cn('text-slate-300', sizes.icon)} strokeWidth={1.5} />
        </div>
      )}

      {title && (
        <h3 className={cn('font-semibold text-slate-600 mb-1', sizes.title)}>{title}</h3>
      )}

      {description && (
        <p className={cn('text-slate-500 max-w-xs leading-relaxed', sizes.desc)}>{description}</p>
      )}

      {action && (
        <Button
          onClick={action.onClick}
          size="sm"
          className="mt-5 bg-purple-600 hover:bg-purple-700 text-white gap-2"
        >
          {action.icon && <action.icon className="w-4 h-4" />}
          {action.label}
        </Button>
      )}
    </div>
  );
}