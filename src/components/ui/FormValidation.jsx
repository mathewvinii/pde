import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ValidatedInput({ 
  error, 
  success, 
  className,
  ...props 
}) {
  return (
    <input
      className={cn(
        'w-full px-3 py-2 rounded-md border transition-all duration-200',
        'focus:outline-none focus:ring-2',
        error ? 'border-red-300 bg-red-50/30 focus:ring-red-200 focus:border-red-500' :
        success ? 'border-green-300 bg-green-50/30 focus:ring-green-200 focus:border-green-500' :
        'border-slate-300 bg-white focus:ring-purple-200 focus:border-purple-500',
        className
      )}
      {...props}
    />
  );
}

export function ValidatedSelect({
  error,
  success,
  className,
  ...props
}) {
  return (
    <select
      className={cn(
        'w-full px-3 py-2 rounded-md border bg-white transition-all duration-200',
        'focus:outline-none focus:ring-2',
        error ? 'border-red-300 focus:ring-red-200 focus:border-red-500' :
        success ? 'border-green-300 focus:ring-green-200 focus:border-green-500' :
        'border-slate-300 focus:ring-purple-200 focus:border-purple-500',
        className
      )}
      {...props}
    />
  );
}

export function ValidationMessage({ error, success, message }) {
  if (!message) return null;

  return (
    <div className={cn(
      'flex items-center gap-2 text-xs font-medium mt-1.5',
      error ? 'text-red-600' : success ? 'text-green-600' : 'text-slate-600'
    )}>
      {error && <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />}
      {success && <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />}
      {message}
    </div>
  );
}

export function FormGroup({ label, error, success, required, children }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-sm font-medium text-slate-700">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      {children}
      {(error || success) && (
        <ValidationMessage 
          error={error} 
          success={success} 
          message={error || success}
        />
      )}
    </div>
  );
}