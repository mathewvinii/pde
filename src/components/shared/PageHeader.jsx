import React from 'react';

/**
 * PageHeader — Enterprise BI Premium
 * Cabeçalho padrão para todas as páginas: branco, borda fina, sem gradientes.
 */
export default function PageHeader({ icon, title, subtitle, children }) {
  return (
    <div
      className="px-5 md:px-6 py-4 mb-5"
      style={{
        background: '#ffffff',
        border: '1px solid #E5E7EB',
        borderRadius: '12px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-3">
            {icon && (
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: '#EFF6FF', color: '#2563EB' }}
              >
                {React.cloneElement(icon, { className: 'w-4.5 h-4.5', style: { width: '18px', height: '18px' } })}
              </div>
            )}
            <div>
              <h1
                className="text-[1.0625rem] md:text-[1.125rem] font-bold leading-tight"
                style={{ color: '#111827', letterSpacing: '-0.02em' }}
              >
                {title}
              </h1>
              {subtitle && (
                <p className="text-[11.5px] mt-0.5" style={{ color: '#6B7280' }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {children && (
            <div className="w-full sm:w-auto flex items-center gap-2 flex-wrap">
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}