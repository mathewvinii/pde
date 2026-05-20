// Mobile-specific optimizations

// Prevent layout shift on scroll
export function lockBodyScroll() {
  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
  document.body.style.overflow = 'hidden';
  document.body.style.paddingRight = `${scrollbarWidth}px`;
}

export function unlockBodyScroll() {
  document.body.style.overflow = '';
  document.body.style.paddingRight = '';
}

// Optimize touch events
export function preventDoubleTap(element) {
  let lastTouchTime = 0;
  element.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchTime < 300) {
      e.preventDefault();
    }
    lastTouchTime = now;
  });
}

// Battery status check
export async function checkBatteryStatus() {
  if ('getBattery' in navigator) {
    try {
      const battery = await navigator.getBattery?.();
      return {
        level: battery?.level,
        charging: battery?.charging,
        lowBattery: battery?.level < 0.2,
      };
    } catch (e) {
      return null;
    }
  }
  return null;
}

// Network status check
export function getNetworkStatus() {
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  return {
    type: connection?.effectiveType || '4g',
    downlink: connection?.downlink,
    rtt: connection?.rtt,
    saveData: connection?.saveData || false,
  };
}

// Reduce animations on low-end devices
export function shouldReduceMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}