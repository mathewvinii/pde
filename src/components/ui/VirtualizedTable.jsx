import React, { useRef, useState, useCallback, memo } from 'react';

/**
 * Tabela virtualizada: renderiza apenas as linhas visíveis na viewport.
 * Use quando a lista tiver mais de ~100 itens para evitar lentidão.
 *
 * Props:
 *  - rows: array de dados
 *  - rowHeight: altura fixa por linha (px)
 *  - containerHeight: altura do container de scroll (px)
 *  - overscan: linhas extras acima/abaixo do viewport (buffer)
 *  - renderRow: (row, index) => JSX
 *  - header: JSX do cabeçalho (<thead>)
 *  - emptyMessage: string quando rows.length === 0
 *  - className: classes extras no wrapper
 */
const VirtualizedTable = memo(({
  rows = [],
  rowHeight = 52,
  containerHeight = 500,
  overscan = 5,
  renderRow,
  header,
  emptyMessage = 'Nenhum registro encontrado',
  className = '',
}) => {
  const containerRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);

  const handleScroll = useCallback((e) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const totalHeight = rows.length * rowHeight;
  const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const endIndex = Math.min(
    rows.length,
    Math.ceil((scrollTop + containerHeight) / rowHeight) + overscan
  );

  const visibleRows = rows.slice(startIndex, endIndex);
  const paddingTop = startIndex * rowHeight;
  const paddingBottom = (rows.length - endIndex) * rowHeight;

  if (rows.length === 0) {
    return (
      <div className={`flex flex-col ${className}`}>
        <table className="min-w-full table-fixed">
          {header}
        </table>
        <div className="flex items-center justify-center py-16 text-slate-500 text-sm">
          {emptyMessage}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`overflow-auto ${className}`}
      style={{ height: containerHeight }}
      onScroll={handleScroll}
    >
      <table className="min-w-full table-fixed">
        {header}
        <tbody>
          {paddingTop > 0 && (
            <tr style={{ height: paddingTop }} aria-hidden="true">
              <td />
            </tr>
          )}
          {visibleRows.map((row, localIndex) =>
            renderRow(row, startIndex + localIndex)
          )}
          {paddingBottom > 0 && (
            <tr style={{ height: paddingBottom }} aria-hidden="true">
              <td />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
});

VirtualizedTable.displayName = 'VirtualizedTable';
export default VirtualizedTable;