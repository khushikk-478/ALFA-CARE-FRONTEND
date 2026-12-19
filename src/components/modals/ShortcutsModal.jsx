import React, { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const GROUPS = [
  {
    title: 'QUICK BILLING COUNTER',
    items: [
      ['Open New Bill screen', 'F2'],
      ['Focus Patient Search', 'F3'],
      ['Focus Doctor Selector', 'F4'],
      ['Focus Service / Package Search', 'F6'],
      ['Jump to Payment collection section', 'F8'],
      ['Save Bill', 'F9'],
      ['Save & Print Payment Receipt', 'F10'],
      ['Remove highlighted line item', 'Delete'],
    ],
  },
  {
    title: 'PAYMENTS & RECEIPTS',
    items: [
      ['Print last generated receipt', 'F11'],
      ['Receive outstanding payment', 'F12'],
      ['Print current active document / receipt', 'Ctrl + P'],
    ],
  },
  {
    title: 'GENERAL NAVIGATION',
    items: [
      ['Open Global Search & Command Palette', 'Ctrl + K'],
      ['Quick register new patient', 'Ctrl + N'],
      ['Open this Keyboard Shortcuts cheat sheet', '?'],
      ['Close active modal / dialog', 'Esc'],
      ['Navigate between input fields', 'Tab / Shift+Tab'],
    ],
  },
];

export default function ShortcutsModal() {
  const { shortcutsOpen, setShortcutsOpen } = useApp();

  useEffect(() => {
    if (!shortcutsOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setShortcutsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcutsOpen, setShortcutsOpen]);

  if (!shortcutsOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
      <div className="bg-popover text-popover-foreground rounded-xl border border-border shadow-2xl w-full max-w-2xl p-6 relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={() => setShortcutsOpen(false)}
          aria-label="Close"
          className="absolute right-4 top-4 h-7 w-7 rounded-full border border-primary/40 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3 mb-5">
          <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Keyboard className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">Keyboard Shortcuts Reference</h2>
            <p className="text-xs text-muted-foreground">
              Speed up billing and reception workflows without reaching for the mouse.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GROUPS.map((g) => (
            <div key={g.title} className="rounded-lg border border-border/80 bg-muted/20 p-3.5 space-y-2.5">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-primary">{g.title}</h3>
              <div className="space-y-2">
                {g.items.map(([label, key]) => (
                  <div key={label} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-muted-foreground">{label}</span>
                    <kbd className="px-1.5 py-0.5 rounded border border-border bg-card font-mono text-[10px] font-semibold text-foreground shrink-0">
                      {key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
