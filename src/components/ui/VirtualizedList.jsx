import React, { useMemo } from 'react';
import { FixedSizeList as List } from 'react-window';

export function VirtualizedList({
  items = [],
  itemSize = 50,
  height = 400,
  width = '100%',
  renderItem,
  overscanCount = 3,
}) {
  const itemCount = items.length;

  const Row = ({ index, style }) => (
    <div style={style}>
      {renderItem(items[index], index)}
    </div>
  );

  return (
    <List
      height={height}
      itemCount={itemCount}
      itemSize={itemSize}
      width={width}
      overscanCount={overscanCount}
    >
      {Row}
    </List>
  );
}