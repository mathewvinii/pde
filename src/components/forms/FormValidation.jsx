import React from 'react';
import { AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export function FormError({ message, show = true }) {
  if (!show || !message) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm"
    >
      <AlertCircle className="w-4 h-4 flex-shrink-0" />
      <span>{message}</span>
    </motion.div>
  );
}

export function FormField({
  label,
  name,
  type = 'text',
  value,
  onChange,
  onBlur,
  error,
  touched,
  placeholder,
  required = false,
  disabled = false,
  helperText,
  className = '',
}) {
  const showError = touched && error;

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        disabled={disabled}
        className={`
          w-full px-3 py-2 border rounded-lg text-sm
          transition-colors focus:outline-none focus:ring-2
          ${showError 
            ? 'border-red-300 focus:ring-red-200 bg-red-50' 
            : 'border-slate-300 focus:ring-blue-200 focus:border-blue-400'
          }
          ${disabled ? 'bg-slate-100 cursor-not-allowed' : ''}
          ${className}
        `}
      />
      {helperText && !showError && (
        <p className="text-xs text-slate-500">{helperText}</p>
      )}
      <FormError message={error} show={showError} />
    </div>
  );
}

export function FormSubmitButton({
  isLoading = false,
  disabled = false,
  children,
  className = '',
}) {
  return (
    <button
      type="submit"
      disabled={isLoading || disabled}
      className={`
        w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-medium
        transition-colors duration-200
        hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed
        flex items-center justify-center gap-2
        ${className}
      `}
    >
      {isLoading && (
        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
      )}
      {children}
    </button>
  );
}