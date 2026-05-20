import React from 'react';

export function SkipNavLink() {
  return (
    <a
      href="#main-content"
      className="absolute top-0 left-0 z-50 px-3 py-1 bg-purple-600 text-white text-sm font-medium rounded-br-md opacity-0 focus:opacity-100 transition-opacity"
    >
      Pular para conteúdo principal
    </a>
  );
}

export function MainContent({ children, id = 'main-content' }) {
  return (
    <main id={id} className="focus:outline-none" tabIndex={-1}>
      {children}
    </main>
  );
}