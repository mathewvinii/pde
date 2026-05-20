import React, { useMemo } from 'react';
import { FixedSizeList as List } from 'react-window';

/**
 * Wrapper que automaticamente virtualiza listas com >50 itens usando react-window
 * Mantém compatibilidade com componentes existentes
 * 
 * @param {Array} items - Array de itens a renderizar
 * @param {Function} renderItem - (item, index) => JSX
 * @param {number} itemHeight - Altura de cada item em pixels (padrão: 80)
 * @param {string} containerClassName - Classes CSS do container
 * @param {number} height - Altura total do container (padrão: auto, máx 600px)
 * @param {boolean} forceVirtual - Força virtualização mesmo com <50 itens
 */
export default function VirtualizedListWrapper({
  items = [],
  renderItem,
  itemHeight = 80,
  containerClassName = '',
  height = 600,
  forceVirtual = false,
  noVirtualThreshold = 50
}) {
  const shouldVirtualize = items.length > noVirtualThreshold || forceVirtual;

  // Se poucos itens, renderiza normalmente (sem overhead de virtualização)
  if (!shouldVirtualize) {
    return (
      <div className={`space-y-2 ${containerClassName}`}>
        {items.map((item, index) => (
          <div key={item.id || index}>
            {renderItem(item, index)}
          </div>
        ))}
      </div>
    );
  }

  // Virtualizado com react-window
  const Row = ({ index, style }) => (
    <div style={style} key={items[index]?.id || index}>
      {renderItem(items[index], index)}
    </div>
  );

  return (
    <div className={`border border-slate-200 rounded-lg overflow-hidden ${containerClassName}`}>
      <List
        height={height}
        itemCount={items.length}
        itemSize={itemHeight}
        width="100%"
        overscanCount={5}
      >
        {Row}
      </List>
    </div>
  );
}