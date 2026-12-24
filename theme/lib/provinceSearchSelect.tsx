import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { fnbFieldInputClass } from '../sections/fnbCheckoutShared';
import { filterLocations } from './provinceSearch';

const FIELD = `${fnbFieldInputClass} text-left`;

type Props = {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  searchPlaceholder: string;
  emptyLabel: string;
  listLabel: string;
  clearLabel: string;
};

export function ProvinceSearchSelect({
  value, options, onChange, searchPlaceholder, emptyLabel, listLabel, clearLabel,
}: Props) {
  const uid = useId();
  const listId = `${uid}-list`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0, maxH: 280 });

  const filtered = useMemo(() => filterLocations(options, query), [options, query]);

  useEffect(() => {
    if (!open) return;
    const i = filtered.indexOf(value);
    setActive(i < 0 ? 0 : i);
  }, [open, filtered, value]);

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const el = triggerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const gap = 8;
      const below = window.innerHeight - r.bottom - gap;
      const above = r.top - gap;
      const placeBelow = below >= 220 || below >= above;
      const maxH = Math.min(320, Math.max(160, placeBelow ? below : above));
      setPos({
        top: placeBelow ? r.bottom + gap : Math.max(8, r.top - gap - maxH),
        left: r.left,
        width: r.width,
        maxH,
      });
    };
    place();
    const id = requestAnimationFrame(() => searchRef.current?.focus());
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    setQuery('');
    triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setOpen(false);
      setQuery('');
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const pick = (next: string) => {
    onChange(next);
    close();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(filtered.length - 1, i + 1)); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); return; }
    if (e.key === 'Home') { e.preventDefault(); setActive(0); return; }
    if (e.key === 'End') { e.preventDefault(); setActive(Math.max(0, filtered.length - 1)); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      const hit = filtered[active];
      if (hit) pick(hit);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-haspopup="listbox"
        className={`${FIELD} flex items-center justify-between gap-2 ${open ? 'shadow-[inset_0_0_0_2px] shadow-primary' : ''}`}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <span className="min-w-0 truncate">{value || options[0]}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>
      {open && createPortal(
        <div
          ref={panelRef}
          role="presentation"
          style={{ top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxH }}
          className="fixed z-50 flex flex-col overflow-hidden rounded-2xl bg-card shadow-lg ring-1 ring-border"
          onKeyDown={onKey}
        >
          <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2.5">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => { setQuery(e.target.value); setActive(0); }}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              aria-autocomplete="list"
              aria-controls={listId}
              aria-activedescendant={filtered[active] ? `${uid}-opt-${active}` : undefined}
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent text-[0.98rem] text-foreground outline-none placeholder:text-muted-foreground"
            />
            {query ? (
              <button
                type="button"
                onClick={() => { setQuery(''); searchRef.current?.focus(); }}
                className="grid h-6 w-6 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label={clearLabel}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          <ul id={listId} role="listbox" aria-label={listLabel} className="min-h-0 flex-1 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-muted-foreground">{emptyLabel}</li>
            ) : filtered.map((opt, i) => {
              const selected = opt === value;
              const hi = i === active;
              return (
                <li
                  key={opt}
                  id={`${uid}-opt-${i}`}
                  role="option"
                  aria-selected={selected}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-[0.98rem] ${
                    selected ? 'bg-primary text-primary-foreground' : hi ? 'bg-primary/10 text-foreground' : 'text-foreground hover:bg-muted'
                  }`}
                  ref={hi ? (node) => { node?.scrollIntoView({ block: 'nearest' }); } : undefined}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => { e.preventDefault(); pick(opt); }}
                >
                  <span className="min-w-0 truncate">{opt}</span>
                  {selected ? <Check className="h-4 w-4 shrink-0" strokeWidth={3} aria-hidden /> : null}
                </li>
              );
            })}
          </ul>
        </div>,
        document.body,
      )}
    </>
  );
}
