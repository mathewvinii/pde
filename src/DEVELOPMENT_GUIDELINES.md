# 📋 Guia de Desenvolvimento - Padrões & Standards

**Última atualização:** 2026-05-14  
**Workspace:** Design System + Performance Optimized  
**Status:** ✅ Pronto para novas features

---

## 🎯 Princípios Fundamentais

1. **Nunca romper o Design System** — Toda feature nova segue `DESIGN_SYSTEM.md`
2. **Performance First** — Aplicar otimizações de `OPTIMIZATION_REPORT.md`
3. **Mobile-First** — Sempre começar com responsividade mobile
4. **Zero Tech Debt** — Código limpo, sem comentários desnecessários, sem duplicação

---

## 📦 Stack Verificado & Pronto

```
✅ React 18.2 + React Router v6
✅ Tailwind CSS 3 (design tokens em index.css + tailwind.config.js)
✅ Radix UI (componentes acessíveis)
✅ React Query (@tanstack/react-query v5)
✅ Framer Motion (animações)
✅ Lucide React (ícones)
✅ Sonner (toasts)
✅ Zod (validação)
✅ React Hook Form (formulários)
```

❌ **NÃO instalar:** Next.js, Redux, Axios, styled-components, etc.

---

## 🎨 Design System Quick Check

### Header Padrão (Obrigatório)
```jsx
<div className="bg-gradient-to-br from-purple-200 via-purple-100 to-purple-50 p-6 sm:p-8 rounded-b-3xl shadow-sm">
  <div className="max-w-7xl mx-auto">
    {/* Conteúdo */}
  </div>
</div>
```

### Cores (Memorizar)
```
Primária:  purple-600 (#7c3aed)
Sucesso:   green-700 (#15803d)
Erro:      red-700 (#be123c)
Aviso:     yellow-700 (#b45309)
Info:      blue-700 (#1d4ed8)
Borders:   purple-200
Focus:     purple-200 ring
```

### Components (Usar sempre)
```jsx
import PageHeader from "@/components/shared/PageHeader";
import MobileFilters from "@/components/ui/MobileFilters";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
```

---

## 🚀 Performance Checklist (Antes de Commitar)

- [ ] **Bundle Size** — Nenhum arquivo > 200 linhas (splittar em componentes)
- [ ] **Imports** — Apenas `@/api`, `@/lib`, `@/components`, `@/entities`
- [ ] **useCallback/useMemo** — Em handleClick/handleChange com arrays grande
- [ ] **Lazy Loading** — Modais pesados com `React.lazy()`
- [ ] **Safe Area** — Mobile: `pb-[calc(60px+env(safe-area-inset-bottom,0px))]`
- [ ] **No Motion.div** — Usar CSS transitions em vez de Framer Motion desnecessariamente
- [ ] **Cache Strategy** — React Query já configurado (staleTime: 5min, gcTime: 30min)

---

## 📱 Responsividade Padrão

### Mobile-First Breakpoints
```
Mobile:  < 640px   (Tailwind: default)
Tablet:  640-768px (Tailwind: sm: md:)
Desktop: > 768px   (Tailwind: md:)
```

### Template Mínimo Responsivo
```jsx
export default function NovaPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <PageHeader icon={<Icon />} title="Título" subtitle="Descrição" />
      
      {/* Container */}
      <div className="max-w-7xl mx-auto p-4 sm:p-6">
        {/* Filtros Mobile (hidden em desktop) */}
        <MobileFilters activeFiltersCount={0} />
        
        {/* Conteúdo */}
        <Card className="bg-white rounded-xl border-purple-200 shadow-md">
          <CardHeader className="bg-purple-50 border-b border-purple-200">
            <CardTitle>Título Card</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            {/* Tabela ou lista */}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
```

---

## 🔄 Fluxo de Dados

### Entidades (Base44 SDK)
```javascript
import { base44 } from '@/api/base44Client';

// Listar
const items = await base44.entities.MyEntity.list();

// Filtrar
const filtered = await base44.entities.MyEntity.filter({ status: 'ativo' });

// Criar
await base44.entities.MyEntity.create({ name: 'Novo' });

// Atualizar
await base44.entities.MyEntity.update(id, { name: 'Atualizado' });

// Deletar
await base44.entities.MyEntity.delete(id);
```

### React Query (Para componentes)
```javascript
import { useQuery } from '@tanstack/react-query';

const { data, isLoading, error } = useQuery({
  queryKey: ['myData'],
  queryFn: () => base44.entities.MyEntity.list(),
});
```

---

## 🎯 Padrão de Página + Modal

### Página
```jsx
// pages/MinhaPage.jsx
import { useState } from 'react';
import PageHeader from '@/components/shared/PageHeader';
import MyModal from '@/components/modals/MyModal';

export default function MinhaPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader icon={<Icon />} title="Minha Página" />
      
      <div className="max-w-7xl mx-auto p-6">
        <Button onClick={() => setIsModalOpen(true)}>+ Novo</Button>
      </div>
      
      {isModalOpen && <MyModal onClose={() => setIsModalOpen(false)} />}
    </div>
  );
}
```

### Modal (Componente)
```jsx
// components/modals/MyModal.jsx
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export default function MyModal({ onClose }) {
  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo Item</DialogTitle>
        </DialogHeader>
        
        {/* Formulário */}
        
        <div className="flex gap-2 justify-end mt-6">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button>Salvar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

---

## 🛑 Erros Comuns (Evitar!)

### ❌ NÃO FAZER
```jsx
// Animações pesadas em mobile
<motion.div animate={{ x: 100 }} transition={{ duration: 0.5 }}>

// Importar componentes inúteis
import { Suspense, lazy } from 'react'; // Não usa lazy routes

// Estado duplicado
const [user, setUser] = useState(null);
useEffect(() => setUser(authUser), [authUser]);

// Padding sem safe-area
pb-16  // ❌ Quebra em notch

// Comentários desnecessários
// isso é um usuário
const user = await base44.auth.me();

// Arquivos gigantes (>200 linhas)
// Splittar em componentes menores!
```

### ✅ FAZER
```jsx
// CSS transitions (mais eficientes)
<div className="transition-opacity duration-300">

// Lazy load apenas modais/páginas pesadas
const HeavyModal = React.lazy(() => import('./HeavyModal'));

// Usar context ou props direto
const { authUser } = useAuth();

// Safe-area handling
pb-[calc(60px+env(safe-area-inset-bottom,0px))]

// Código auto-explicativo
const user = await base44.auth.me();

// Componentes focados
// ✅ Cada arquivo < 200 linhas
```

---

## 📂 Estrutura de Pastas (Manter)

```
src/
├── pages/              # Páginas (uma por arquivo)
├── components/
│   ├── ui/            # Shadcn/Radix (não editar!)
│   ├── shared/        # Componentes reutilizáveis (PageHeader, etc.)
│   ├── modals/        # Modais (reutilizáveis)
│   ├── dashboard/     # Componentes Dashboard
│   ├── layout/        # Layout components
│   └── hooks/         # Custom hooks
├── lib/               # Utilities (auth, query-client, etc.)
├── api/               # SDK clients
├── entities/          # JSON schemas (não editar!)
├── functions/         # Backend functions (Deno)
├── utils/             # Helpers puros
└── index.css          # Design tokens + globais
```

---

## ✔️ Checklist de Nova Feature

Antes de abrir PR:

- [ ] Segue `DESIGN_SYSTEM.md` (cores, layout, tipografia)
- [ ] Responsive (mobile-first, testado em 375px)
- [ ] Zero animações desnecessárias
- [ ] Bundle splitting (componentes < 200 linhas)
- [ ] useCallback/useMemo onde relevante
- [ ] Safe-area em elementos fixed/sticky
- [ ] Sem comentários de código
- [ ] Sem imports desnecessários
- [ ] Sem estado duplicado
- [ ] React Query para dados remotos
- [ ] Error boundaries em modais/pages
- [ ] Loading states implementados
- [ ] Acessibilidade (labels, alt text, keyboard nav)

---

## 📞 Dúvidas?

**Design:** Ver `DESIGN_SYSTEM.md`  
**Performance:** Ver `OPTIMIZATION_REPORT.md`  
**UX/A11y:** Ver `UX_OPTIMIZATION_AUDIT_2026.md`  

---

**Princípio:** Construir features rápidas, bonitas, performáticas e sem quebrar o que já existe. 🚀