import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { Search, Building2, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Supplier {
  id: string;
  name: string;
  company: string | null;
  phone: string | null;
}

interface SupplierComboboxProps {
  suppliers: Supplier[];
  value: string;
  onChange: (supplierId: string) => void;
  placeholder?: string;
  className?: string;
}

export const SupplierCombobox = ({
  suppliers,
  value,
  onChange,
  placeholder = '-- نام شرکت یا شخص --',
  className,
}: SupplierComboboxProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedSupplier = suppliers.find(s => s.id === value);

  const safeSearch = search.replace(/[<>'"`;\\]/g, '').toLowerCase();
  const filteredSuppliers = suppliers.filter(s =>
    s.name.toLowerCase().includes(safeSearch) ||
    (s.company && s.company.toLowerCase().includes(safeSearch))
  );

  useEffect(() => {
    setHighlightedIndex(0);
  }, [search]);

  useEffect(() => {
    if (isOpen && listRef.current) {
      const item = listRef.current.children[highlightedIndex] as HTMLElement;
      item?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex, isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (supplierId: string) => {
    onChange(supplierId);
    setIsOpen(false);
    setSearch('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => prev < filteredSuppliers.length - 1 ? prev + 1 : prev);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => prev > 0 ? prev - 1 : 0);
        break;
      case 'Enter':
        e.preventDefault();
        if (filteredSuppliers[highlightedIndex]) handleSelect(filteredSuppliers[highlightedIndex].id);
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setSearch('');
        break;
      case 'Tab':
        setIsOpen(false);
        setSearch('');
        break;
    }
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div
        className={cn(
          "input-enterprise flex items-center gap-2 cursor-pointer transition-all",
          isOpen && "ring-2 ring-primary/50 border-primary"
        )}
        onClick={() => {
          setIsOpen(true);
          setTimeout(() => inputRef.current?.focus(), 0);
        }}
      >
        {isOpen ? (
          <>
            <Search size={16} className="text-muted-foreground shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="جستجوی تأمین‌کننده..."
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-muted-foreground"
              autoFocus
            />
          </>
        ) : (
          <>
            <Building2 size={16} className="text-muted-foreground shrink-0" />
            <span className={cn(
              "flex-1 text-sm truncate",
              !selectedSupplier && "text-muted-foreground"
            )}>
              {selectedSupplier
                ? `${selectedSupplier.name}${selectedSupplier.company ? ` - ${selectedSupplier.company}` : ''}`
                : placeholder
              }
            </span>
            <ChevronDown size={16} className="text-muted-foreground shrink-0" />
          </>
        )}
      </div>

      {isOpen && (
        <ul
          ref={listRef}
          className="absolute z-50 w-full mt-1 max-h-60 overflow-auto rounded-xl border border-border bg-background shadow-xl animate-fade-in"
        >
          {filteredSuppliers.length === 0 ? (
            <li className="px-4 py-3 text-sm text-muted-foreground text-center">
              تأمین‌کننده‌ای یافت نشد
            </li>
          ) : (
            filteredSuppliers.map((supplier, index) => (
              <li
                key={supplier.id}
                onClick={() => handleSelect(supplier.id)}
                className={cn(
                  "px-4 py-3 text-sm cursor-pointer transition-colors flex items-center justify-between gap-2",
                  index === highlightedIndex && "bg-primary/10 text-primary",
                  value === supplier.id && "bg-primary text-primary-foreground font-bold",
                  index !== highlightedIndex && value !== supplier.id && "hover:bg-muted"
                )}
              >
                <span className="font-medium truncate">{supplier.name}</span>
                {supplier.company && (
                  <span className={cn(
                    "text-xs shrink-0",
                    value === supplier.id ? "text-primary-foreground/70" : "text-muted-foreground"
                  )}>
                    {supplier.company}
                  </span>
                )}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
};
