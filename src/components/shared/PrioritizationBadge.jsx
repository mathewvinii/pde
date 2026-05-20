import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Crown, Diamond, Medal, Award, Circle } from 'lucide-react';

/**
 * Componente reutilizável para exibir informações de Matriz de Priorização
 * com ícones e cores condicionais
 */
const PrioritizationBadge = ({ 
  category, 
  size = 'default', // 'sm', 'default', 'lg'
  showIcon = true, 
  showText = true,
  variant = 'badge' // 'badge', 'text', 'pill'
}) => {
  if (!category) return null;

  const categoryLower = category.toLowerCase();
  
  const getConfig = () => {
    switch (categoryLower) {
      case 'ouro':
        return {
          icon: Crown,
          color: 'text-yellow-600',
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200',
          gradientFrom: 'from-yellow-400',
          gradientTo: 'to-yellow-600'
        };
      case 'diamante':
        return {
          icon: Diamond,
          color: 'text-slate-700',
          bgColor: 'bg-slate-100',
          borderColor: 'border-slate-300',
          gradientFrom: 'from-slate-500',
          gradientTo: 'to-slate-700'
        };
      case 'prata':
        return {
          icon: Medal,
          color: 'text-slate-500',
          bgColor: 'bg-slate-50',
          borderColor: 'border-slate-200',
          gradientFrom: 'from-slate-300',
          gradientTo: 'to-slate-500'
        };
      case 'bronze':
        return {
          icon: Award,
          color: 'text-amber-800',
          bgColor: 'bg-amber-50',
          borderColor: 'border-amber-200',
          gradientFrom: 'from-amber-600',
          gradientTo: 'to-amber-800'
        };
      case 'inox':
        return {
          icon: Circle,
          color: 'text-gray-400',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          gradientFrom: 'from-gray-300',
          gradientTo: 'to-gray-400'
        };
      default:
        return {
          icon: Circle,
          color: 'text-gray-500',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          gradientFrom: 'from-gray-400',
          gradientTo: 'to-gray-500'
        };
    }
  };

  const config = getConfig();
  const IconComponent = config.icon;

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return {
          text: 'text-xs',
          icon: 'w-3 h-3',
          padding: 'px-2 py-1',
          gap: 'gap-1'
        };
      case 'lg':
        return {
          text: 'text-base',
          icon: 'w-5 h-5',
          padding: 'px-4 py-2',
          gap: 'gap-2'
        };
      default:
        return {
          text: 'text-sm',
          icon: 'w-4 h-4',
          padding: 'px-2.5 py-1',
          gap: 'gap-1.5'
        };
    }
  };

  const sizeClasses = getSizeClasses();

  if (variant === 'text') {
    return (
      <span className={`inline-flex items-center ${sizeClasses.gap} ${config.color} font-medium`}>
        {showIcon && <IconComponent className={sizeClasses.icon} />}
        {showText && <span className={sizeClasses.text}>{category}</span>}
      </span>
    );
  }

  if (variant === 'pill') {
    return (
      <div className={`inline-flex items-center ${sizeClasses.gap} ${sizeClasses.padding} rounded-full ${config.bgColor} ${config.borderColor} border`}>
        {showIcon && <IconComponent className={`${sizeClasses.icon} ${config.color}`} />}
        {showText && <span className={`${sizeClasses.text} ${config.color} font-medium`}>{category}</span>}
      </div>
    );
  }

  // Default badge variant
  return (
    <Badge 
      variant="outline" 
      className={`${config.bgColor} ${config.color} ${config.borderColor} ${sizeClasses.padding} ${sizeClasses.gap} font-medium border inline-flex items-center`}
    >
      {showIcon && <IconComponent className={sizeClasses.icon} />}
      {showText && <span className={sizeClasses.text}>{category}</span>}
    </Badge>
  );
};

export default PrioritizationBadge;