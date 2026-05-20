import React, { useEffect, useRef, useState } from 'react';

export function useFocusManagement(initialFocus = null) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (initialFocus) {
      const element = containerRef.current?.querySelector(initialFocus);
      if (element) {
        setTimeout(() => element.focus(), 100);
      }
    }
  }, [initialFocus]);

  return containerRef;
}

export function useKeyboardNavigation(items = [], onSelect = null) {
  const [focusedIndex, setFocusedIndex] = React.useState(0);

  const handleKeyDown = (e) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setFocusedIndex(prev => (prev + 1) % items.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setFocusedIndex(prev => (prev - 1 + items.length) % items.length);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (onSelect) onSelect(items[focusedIndex]);
        break;
      default:
        break;
    }
  };

  return { focusedIndex, handleKeyDown };
}

export function useAnnounceLiveRegion(message, delay = 0) {
  const liveRegionRef = useRef(null);

  const announce = (text) => {
    if (liveRegionRef.current) {
      liveRegionRef.current.textContent = text;
    }
  };

  return { liveRegionRef, announce };
}

// Helper para criar aria-labels descritivos
export function createAriaLabel(primary, secondary = null) {
  return secondary ? `${primary}. ${secondary}` : primary;
}