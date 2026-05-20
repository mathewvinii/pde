import React from 'react';
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ currentPage, totalPages, onPageChange, totalItems, pageSize, itemLabel = 'itens' }) {
  if (totalPages <= 1) return null;

  const from = (currentPage - 1) * pageSize + 1;
  const to = Math.min(currentPage * pageSize, totalItems);

  const pages = [];
  const maxVisible = 5;
  let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  let end = Math.min(totalPages, start + maxVisible - 1);
  if (end - start + 1 < maxVisible) start = Math.max(1, end - maxVisible + 1);

  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6 pt-4 border-t border-slate-200">
      <p className="text-sm text-slate-500">
        Mostrando <span className="font-medium text-slate-700">{from}–{to}</span> de <span className="font-medium text-slate-700">{totalItems}</span> {itemLabel}
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="outline" size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="h-8 w-8 p-0"
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        {start > 1 && (
          <>
            <Button variant="outline" size="sm" onClick={() => onPageChange(1)} className="h-8 w-8 p-0 text-xs">1</Button>
            {start > 2 && <span className="text-slate-400 px-1">…</span>}
          </>
        )}
        {pages.map(p => (
          <Button
            key={p} size="sm"
            variant={p === currentPage ? 'default' : 'outline'}
            onClick={() => onPageChange(p)}
            className={`h-8 w-8 p-0 text-xs ${p === currentPage ? 'bg-purple-600 hover:bg-purple-700 border-purple-600' : ''}`}
          >
            {p}
          </Button>
        ))}
        {end < totalPages && (
          <>
            {end < totalPages - 1 && <span className="text-slate-400 px-1">…</span>}
            <Button variant="outline" size="sm" onClick={() => onPageChange(totalPages)} className="h-8 w-8 p-0 text-xs">{totalPages}</Button>
          </>
        )}
        <Button
          variant="outline" size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="h-8 w-8 p-0"
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}