# Design System — PDE Trade Vision Enterprise

> **Versão:** 3.0 — Identidade Visual Enterprise (Mai/2026)
> **Referências:** Stripe, Linear, Salesforce
> **Stack:** React + Tailwind CSS + shadcn/ui + Inter Font

---

## Princípios de Design Enterprise

### Filosofia
- **Sobriedade sobre decoração**: Sem gradientes exagerados, sem sombras teatrais
- **Hierarquia operacional**: Informação relevante em destaque, metadados em segundo plano
- **Espaço como linguagem**: Espaçamentos consistentes criam ritmo e leitura rápida
- **Cores com propósito**: Cada cor carrega semântica, nunca decorativa
- **Mobile-first rigoroso**: Toda tela deve funcionar perfeitamente em 375px

### Anti-padrões Proibidos
- `from-purple-600 to-indigo-500` — gradientes exagerados em headers
- `rounded-3xl` em containers/cards de página
- `shadow-2xl` em cards comuns
- `bg-purple-50 border-purple-200` — paleta "purple" está descontinuada
- `text-purple-600/700/800` — use tokens do design system
- Múltiplos gradientes na mesma tela
- Bordas grossas (> 1px) em containers primários

---

## Paleta de Cores (Tokens Oficiais)

### Primária — Índigo Corporativo
- Primary: `hsl(231 48% 34%)` → #2d3a8c (ações, links ativos, botões primários)
- Primary hover: `hsl(231 48% 28%)`
- Primary light: `hsl(228 40% 95%)` → backgrounds sutis de destaque

### Superfícies
- Background canvas: `hsl(216 20% 97%)` → #f4f6f9
- Card/branco: `hsl(0 0% 100%)` → #ffffff
- Borda padrão: `hsl(216 18% 89%)` → #dde3ea
- Muted: `hsl(216 18% 93%)` → #edf0f4

### Semânticas
- Sucesso: bg `#f0fdf4` / border `#d1fae5` / text `#15803d`
- Aviso:   bg `#fefce8` / border `#fef08a` / text `#a16207`
- Erro:    bg `#fff1f2` / border `#fecdd3` / text `#be123c`
- Info:    bg `#eff6ff` / border `#bfdbfe` / text `#1d4ed8`
- Neutro:  bg `#f8fafc` / border `#e2e8f0` / text `#334155`

### Texto
- Primário:    #0f172a (slate-900)
- Secundário:  #1e293b (slate-800)
- Caption:     #475569 (slate-600)
- Muted:       #64748b (slate-500)
- Placeholder: #94a3b8 (slate-400)

### Sidebar (Dark Navy)
- background:  `hsl(228 30% 12%)`
- border:      `hsl(228 25% 18%)`
- item ativo:  `hsl(231 48% 34% / 0.25)` bg + `hsl(231 60% 76%)` text
- item hover:  `hsl(228 25% 18%)` bg
- text muted:  `hsl(216 16% 48%)`

---

## Tipografia

### Fonte: Inter (Google Fonts)
Carregada via `index.html` e declarada em `index.css`.

### Hierarquia de Texto

| Uso                | Tamanho         | Peso        | Cor            |
|--------------------|-----------------|-------------|----------------|
| Título de Página   | 1.375rem        | 700 (bold)  | #0f172a        |
| Título de Seção    | 0.9375rem       | 600 (semi)  | #1e293b        |
| Título de Widget   | 0.8125rem       | 600 (semi)  | #334155        |
| Label de Dados     | 0.6875rem upper | 600 (semi)  | #64748b        |
| Corpo              | 0.8125rem       | 400         | #1e293b        |
| Caption            | 0.75rem         | 400         | #64748b        |
| Micro              | 0.6875rem       | 400         | #94a3b8        |

---

## Estrutura de Layout

### Container Padrão (Desktop)
```jsx
<div className="min-h-screen" style={{ background: 'hsl(216 20% 97%)' }}>
  <PageHeader icon={<Icon />} title="Título" subtitle="Descrição">
    {/* Ações */}
  </PageHeader>
  <div className="max-w-7xl mx-auto px-5 md:px-6 py-5 space-y-5">
    {/* Conteúdo */}
  </div>
</div>
```

### Container Padrão (Mobile)
```jsx
<div className="px-4 pt-4 pb-6 space-y-4">
  {/* Conteúdo empilhado verticalmente */}
</div>
```

---

## Componentes Padrão

### PageHeader
```jsx
import PageHeader from "@/components/shared/PageHeader";

<PageHeader
  icon={<LayoutDashboard className="w-4 h-4" />}
  title="Dashboard"
  subtitle="Visão geral de performance"
>
  <Button size="sm">Exportar</Button>
</PageHeader>
```
Visual: Branco, borda-bottom sutil, sombra mínima, sem gradiente.

---

### KpiCard
```jsx
import KpiCard from "@/components/ui/KpiCard";

<KpiCard
  label="Avaliações"
  value="142"
  sub="este mês"
  icon={ClipboardList}
  variant="primary"
  trend={{ up: true, value: '+12%' }}
/>
```

Variantes disponíveis:
- `primary` → Índigo corporativo (destaque principal)
- `success` → Emerald/Verde (positivo, aprovado)
- `warning` → Amber/Amarelo (atenção, pendente)
- `danger`  → Rose/Vermelho (crítico, reprovado)
- `info`    → Blue (informativo)
- `neutral` → Slate/Cinza (sem semântica)
- `purple`  → Alias legado (evitar em novos componentes)

---

### Cards e Containers
```jsx
<div className="bg-white border border-slate-200 rounded-[10px] shadow-sm">
  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
    <h3 className="text-[13px] font-semibold text-slate-700">Título</h3>
  </div>
  <div className="p-4">
    {/* Conteúdo */}
  </div>
</div>
```

---

### Tabelas
```jsx
<div className="bg-white border border-slate-200 rounded-[10px] overflow-hidden">
  <div className="overflow-x-auto">
    <table className="w-full text-sm">
      <thead>
        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Coluna
          </th>
        </tr>
      </thead>
      <tbody>
        <tr className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
          <td className="px-4 py-3 text-[13px] text-slate-700">Valor</td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
```

---

### Botões
```jsx
// Primário
<Button style={{ background: 'hsl(231 48% 34%)' }} className="text-white hover:opacity-90">
  Ação Principal
</Button>

// Secundário
<Button variant="outline">Ação Secundária</Button>

// Destrutivo
<Button variant="ghost" className="text-red-600 hover:bg-red-50">Excluir</Button>

// Tamanho padrão: size="sm" (h-8) ou default (h-9)
```

---

### Inputs e Formulários
```jsx
// Input padrão — sem classes purple
<Input
  className="h-9 border-slate-200 rounded-lg"
  placeholder="Digite aqui..."
/>

// Label padrão
<Label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
  Campo
</Label>

// Estrutura de campo completa
<div className="space-y-1.5">
  <Label>Campo</Label>
  <Input />
  <p className="text-[11px] text-slate-400">Dica contextual</p>
</div>
```

---

### Badges / Status
```jsx
// Mapeamento semântico
'Aprovada':  'bg-emerald-50 text-emerald-700 border border-emerald-200'
'Pendente':  'bg-amber-50 text-amber-700 border border-amber-200'
'Reprovada': 'bg-red-50 text-red-700 border border-red-200'
'Enviada':   'bg-blue-50 text-blue-700 border border-blue-200'

// Uso
<span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
  Aprovada
</span>
```

---

### Headers de Seção (dentro de cards)
```jsx
<div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
  <div className="w-6 h-6 rounded-md flex items-center justify-center"
    style={{ background: 'hsl(228 40% 95%)', color: 'hsl(231 48% 44%)' }}>
    <Icon className="w-3.5 h-3.5" />
  </div>
  <h3 className="text-[13px] font-semibold text-slate-700">Título</h3>
</div>
```

---

### InfoRow (para leitura de dados)
```jsx
function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 last:border-0">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ background: 'hsl(228 40% 95%)', color: 'hsl(231 48% 40%)' }}>
        <Icon className="w-3.5 h-3.5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">{label}</p>
        <p className="text-[13px] font-medium text-slate-800 truncate mt-0.5">{value || 'Não informado'}</p>
      </div>
    </div>
  );
}
```

---

## Mobile

### Navbar inferior
- Altura: 58px + `env(safe-area-inset-bottom)`
- Background: `rgba(255,255,255,0.97)` com `backdrop-filter: blur(20px)`
- Borda superior: `1px solid hsl(216 18% 91%)`
- Item ativo: Fundo sólido `hsl(231 48% 34%)` (não gradiente)

### Cards mobile
- `rounded-xl` (12px) — nunca `rounded-3xl`
- Padding: `p-4` (16px)
- Sem sombras pesadas: `shadow-sm` máximo

### Hero Mobile (cabeçalho da Home)
- Background sólido `hsl(231 48% 34%)` — sem gradiente
- Nunca usar `from-purple-600 to-indigo-500`

---

## Sidebar Desktop

### Cores
```
background:   hsl(228 30% 12%)
border:       hsl(228 25% 18%)
user card bg: hsl(228 30% 17%)
item ativo:   hsl(231 48% 34% / 0.25) + texto hsl(231 60% 76%)
item hover:   hsl(228 25% 18%)
texto muted:  hsl(216 16% 48%)
```

### Regras de tamanho
- Largura fixa: `w-64` (256px)
- Ícones de menu: `w-[15px] h-[15px]` com `strokeWidth={1.75}` (inativo) e `strokeWidth={2}` (ativo)
- Labels de seção: `text-[9.5px] font-bold tracking-widest uppercase`
- Itens: `text-[12.5px]`

---

## Toast e Notificações

Usar `sonner` via `components/ui/sonner`.

```jsx
import { toast } from "sonner";

toast.success("Salvo com sucesso");
toast.error("Erro ao processar");
toast.warning("Atenção necessária");
toast.info("Informação");
```

---

## Checklist de Conformidade Enterprise

Toda nova página ou componente deve seguir:

- Background de página: `hsl(216 20% 97%)` — nunca `bg-slate-50` sozinho
- Sem `purple` na paleta de cores (usar tokens enterprise)
- PageHeader com título, subtítulo e ações (sem gradiente no header)
- Cards com `border-slate-200 rounded-[10px] shadow-sm`
- Inputs com `border-slate-200` e focus enterprise
- Botões primários com `hsl(231 48% 34%)`
- KpiCard com variante semântica correta
- Labels de dados: uppercase, tracking-wider, slate-400/500
- Responsividade verificada em 375px (mobile)
- Sem `rounded-3xl` em containers de conteúdo
- Sem sombras `shadow-2xl` em cards
- Badges com bordas finas e cores semânticas
- Scrollbar custom (`custom-scrollbar`) em listas longas
- Toasts via `sonner` (não `useToast` legado)

---

## Imports Obrigatórios

```jsx
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import PageHeader from "@/components/shared/PageHeader";
import KpiCard from "@/components/ui/KpiCard";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
```

---

## Exemplo Completo de Página

```jsx
export default function MinhaPage() {
  return (
    <div className="min-h-screen" style={{ background: 'hsl(216 20% 97%)' }}>
      <PageHeader
        icon={<LayoutDashboard className="w-4 h-4" />}
        title="Título da Página"
        subtitle="Descrição breve do módulo"
      >
        <Button
          size="sm"
          className="text-white"
          style={{ background: 'hsl(231 48% 34%)' }}
        >
          Nova Ação
        </Button>
      </PageHeader>

      <div className="max-w-7xl mx-auto px-5 md:px-6 py-5 space-y-5">

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label="Total" value="142" icon={ClipboardList} variant="primary" />
          <KpiCard label="Aprovadas" value="98" icon={CheckCircle2} variant="success" />
          <KpiCard label="Pendentes" value="32" icon={Clock} variant="warning" />
          <KpiCard label="Reprovadas" value="12" icon={XCircle} variant="danger" />
        </div>

        <div className="bg-white border border-slate-200 rounded-[10px] shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-[13px] font-semibold text-slate-700">Lista de Itens</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Nome
                  </th>
                </tr>
              </thead>
              <tbody>
                {/* linhas */}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
``