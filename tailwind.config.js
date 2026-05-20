/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  safelist: [
    /* ── Status / semantic — gerados em runtime via entidades ── */
    'bg-yellow-100', 'text-yellow-800', 'border-yellow-200', 'text-yellow-700',
    'bg-blue-100',   'text-blue-800',   'border-blue-200',   'text-blue-700',
    'bg-indigo-100', 'text-indigo-800', 'border-indigo-200', 'text-indigo-700',
    /* purple preservado para IA/pillar-posicionamento (uso semântico) */
    'bg-purple-100', 'text-purple-800', 'border-purple-200', 'text-purple-700',
    'bg-green-100',  'text-green-800',  'border-green-200',  'text-green-700',
    'bg-orange-100', 'text-orange-800', 'border-orange-200', 'text-orange-700',
    'bg-teal-100',   'text-teal-800',   'border-teal-200',   'text-teal-700',
    'bg-gray-100',   'text-gray-800',   'border-gray-200',   'text-gray-700',
    'bg-slate-100',  'text-slate-700',  'border-slate-200',
    'bg-blue-700',   'text-blue-700',   'bg-orange-700',     'text-orange-700',
    'bg-red-100',    'text-red-700',    'border-red-200',    'text-red-800',
    'bg-emerald-100','text-emerald-800','border-emerald-200','text-emerald-700',
    'bg-amber-100',  'text-amber-800',  'border-amber-200',  'text-amber-700',
    'bg-rose-100',   'text-rose-700',   'border-rose-200',
    'bg-violet-100', 'text-violet-700', 'border-violet-200',
    'bg-cyan-100',   'text-cyan-700',   'border-cyan-200',
    /* ── Enterprise BI tokens — usados via classe dinâmica ── */
    'bg-[#EFF6FF]', 'text-[#2563EB]', 'border-[#BFDBFE]',
    'bg-[#F5F7FA]', 'text-[#111827]', 'border-[#E5E7EB]',
    'bg-[#0B1F4D]',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans:  ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        inter: ['Inter', 'system-ui', 'sans-serif'],
        mono:  ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      fontSize: {
        'xxs': ['0.65rem', { lineHeight: '0.9rem' }],
      },
      borderRadius: {
        lg:   'var(--radius)',
        md:   'calc(var(--radius) - 1px)',
        sm:   'calc(var(--radius) - 3px)',
        xl:   '10px',
        '2xl': '12px',
        '3xl': '16px',
      },
      colors: {
        background:  'hsl(var(--background))',
        foreground:  'hsl(var(--foreground))',
        card: {
          DEFAULT:    'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT:    'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT:    'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT:    'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT:    'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT:    'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT:    'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input:  'hsl(var(--input))',
        ring:   'hsl(var(--ring))',
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))',
        },
        sidebar: {
          DEFAULT:              'hsl(var(--sidebar-background))',
          foreground:           'hsl(var(--sidebar-foreground))',
          primary:              'hsl(var(--sidebar-primary))',
          'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
          accent:               'hsl(var(--sidebar-accent))',
          'accent-foreground':  'hsl(var(--sidebar-accent-foreground))',
          border:               'hsl(var(--sidebar-border))',
          ring:                 'hsl(var(--sidebar-ring))',
        },
        /* ── Enterprise BI color tokens ── */
        bi: {
          deep:     '#0B1F4D',
          electric: '#2563EB',
          neon:     '#3B82F6',
          canvas:   '#F5F7FA',
          border:   '#E5E7EB',
          text:     '#111827',
          muted:    '#6B7280',
          success:  '#10B981',
          danger:   '#EF4444',
          warning:  '#F59E0B',
          ai:       '#8B5CF6',
        },
      },
      boxShadow: {
        /* Enterprise BI shadow scale */
        'xs':       '0 1px 2px rgba(0,0,0,0.04)',
        'card':     '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.03)',
        'card-md':  '0 4px 12px rgba(0,0,0,0.07), 0 1px 3px rgba(0,0,0,0.04)',
        'card-lg':  '0 8px 24px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.04)',
        'sidebar':  '4px 0 24px rgba(11,31,77,0.15)',
        'modal':    '0 8px 40px rgba(0,0,0,0.13), 0 2px 8px rgba(0,0,0,0.06)',
        'dropdown': '0 4px 20px rgba(0,0,0,0.10), 0 1px 3px rgba(0,0,0,0.05)',
        'focus':    '0 0 0 3px rgba(37,99,235,0.15)',
        'blue-glow': '0 2px 8px rgba(37,99,235,0.25)',
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to:   { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to:   { height: '0' },
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          from: { opacity: '0', transform: 'translateX(12px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        'shimmer': {
          '0%':   { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.18s ease-out',
        'accordion-up':   'accordion-up 0.18s ease-out',
        'fade-in':        'fade-in 0.2s ease-out',
        'slide-in-right': 'slide-in-right 0.2s ease-out',
        'shimmer':        'shimmer 1.5s infinite',
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
