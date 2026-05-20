import { useMediaQuery } from './useMediaQuery';

export function useResponsive() {
  const isMobile = useMediaQuery('(max-width: 640px)');
  const isTablet = useMediaQuery('(max-width: 1024px)');
  const isDesktop = useMediaQuery('(min-width: 1025px)');
  const isLandscape = useMediaQuery('(orientation: landscape)');

  return {
    isMobile,
    isTablet,
    isDesktop,
    isLandscape,
    isSmallScreen: isMobile || isTablet,
  };
}