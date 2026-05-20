import React from 'react';
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { X } from 'lucide-react';
import { Button } from "@/components/ui/button";

export default function ImagePreviewModal({ isOpen, onClose, imageUrl }) {
  if (!imageUrl) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black/95">
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-2 text-white hover:bg-white/20 z-50"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </Button>
        <div className="relative w-full h-[80vh] flex items-center justify-center">
          <img
            src={imageUrl}
            alt="Preview"
            className="max-w-full max-h-full object-contain"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}