/**
 * Otimizações de performance globais
 */

// Throttle function
export function throttle(func, limit) {
  let inThrottle;
  return function (...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

// Debounce function
export function debounce(func, delay) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func.apply(this, args), delay);
  };
}

// Request Idle Callback with fallback
export function scheduleIdleTask(callback, timeout = 1000) {
  if ('requestIdleCallback' in window) {
    return requestIdleCallback(callback, { timeout });
  }
  return setTimeout(callback, timeout);
}

// Cancel Idle Task
export function cancelIdleTask(id) {
  if ('cancelIdleCallback' in window) {
    cancelIdleCallback(id);
  } else {
    clearTimeout(id);
  }
}

// Lazy load images
export function observeImages(selector = 'img[data-lazy]') {
  if (!('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const img = entry.target;
        img.src = img.dataset.lazy;
        img.removeAttribute('data-lazy');
        obs.unobserve(img);
      }
    });
  });

  document.querySelectorAll(selector).forEach((img) => observer.observe(img));
}

// Prefetch resources
export function prefetchResource(url, as = 'script') {
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.as = as;
  link.href = url;
  document.head.appendChild(link);
}

// Preload critical resources
export function preloadResource(url, as = 'script') {
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = as;
  link.href = url;
  document.head.appendChild(link);
}

// Monitor performance metrics
export function monitorPerformance() {
  if ('PerformanceObserver' in window) {
    try {
      const perfObserver = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          console.log(`${entry.name}: ${entry.duration}ms`);
        });
      });

      perfObserver.observe({ entryTypes: ['measure', 'navigation'] });
    } catch (e) {
      console.error('Performance monitoring failed:', e);
    }
  }
}

// Get Core Web Vitals (import web-vitals separately if needed)
export function getCoreWebVitals(callback) {
  // Placeholder for future integration with web-vitals library
  if (typeof callback === 'function') {
    callback({ name: 'web-vitals', value: 0 });
  }
}