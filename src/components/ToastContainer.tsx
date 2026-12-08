import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { ToastMessage } from '../types/game';

interface ToastContainerProps {
  toasts: ToastMessage[];
}

export function ToastContainer({ toasts }: ToastContainerProps) {
  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-[#121622]/95 border border-white/[0.12] backdrop-blur-xl shadow-[0_14px_38px_rgba(0,0,0,0.55)] text-sm text-slate-100"
          >
            {toast.type === 'success' && (
              <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0" />
            )}
            {toast.type === 'error' && (
              <AlertCircle className="w-4 h-4 text-[#FF5C39] shrink-0" />
            )}
            {toast.type === 'info' && (
              <Info className="w-4 h-4 text-cyan-400 shrink-0" />
            )}
            <span className="leading-snug">{toast.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
