import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { Search, Package, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Product {
  id: string;
  name: string;
  quantity: number;
  sell_price: number;
  sku: string;
}

interface ProductComboboxProps {
  products: Product[];
  value: string;
  onChange: (productId: string) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  inputRef?: React.RefObject<HTMLInputElement>;
  placeholder?: string;
  className?: string;
  filterByStock?: boolean;
}

export const ProductCombobox = ({
  products,
  value,
  onChange,
  onKeyDown,
  inputRef,
  placeholder = '-- انتخاب جنس --',
  className,
  filterByStock = true,
}: ProductComboboxProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const internalInputRef = useRef<HTMLInputElement>(null);
  const actualInputRef = inputRef || internalInputRef;

  const selectedProduct = products.find(p => p.id === value);

  // Filter products based on search (sanitized)
  const safeSearch = search.replace(/[<>'"`;\\]/g, '').toLowerCase();
  const filteredProducts = products.filter(p => 
    (!filterByStock || p.quantity > 0) && (
      p.name.toLowerCase().includes(safeSearch) ||
      p.sku.toLowerCase().includes(safeSearch)
    )
  );

  // Reset highlighted index when filtered list changes
  useEffect(() => {
    setHighlightedIndex(0);
  }, [search]);

  // Scroll highlighted item into view
  useEffect(() => {
    if (isOpen && listRef.current) {
      const highlightedItem = listRef.current.children[highlightedIndex] as HTMLElement;
      if (highlightedItem) {
        highlightedItem.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex, isOpen]);

  // Close dropdown when clicking outside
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

  const handleSelect = (productId: string) => {
    onChange(productId);
    setIsOpen(false);
    setSearch('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
        return;
      }
      // Pass through to parent handler if not opening
      onKeyDown?.(e);
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => 
          prev < filteredProducts.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => prev > 0 ? prev - 1 : 0);
        break;
      case 'Enter':
        e.preventDefault();
        if (filteredProducts[highlightedIndex]) {
          handleSelect(filteredProducts[highlightedIndex].id);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setSearch('');
        break;
      case 'Tab':
        setIsOpen(false);
        setSearch('');
        onKeyDown?.(e);
        break;
      default:
        break;
    }
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {/* Trigger Button / Search Input */}
      <div
        className={cn(
          "input-enterprise flex items-center gap-2 cursor-pointer transition-all",
          isOpen && "ring-2 ring-primary/50 border-primary"
        )}
        onClick={() => {
          setIsOpen(true);
          setTimeout(() => actualInputRef.current?.focus(), 0);
        }}
      >
        {isOpen ? (
          <>
            <Search size={16} className="text-muted-foreground shrink-0" />
            <input
              ref={actualInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="جستجوی محصول..."
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-muted-foreground"
              autoFocus
            />
          </>
        ) : (
          <>
            <Package size={16} className="text-muted-foreground shrink-0" />
            <span className={cn(
              "flex-1 text-sm line-clamp-1",
              !selectedProduct && "text-muted-foreground"
            )}>
              {selectedProduct 
                ? `${selectedProduct.name} | ${selectedProduct.sku} (موجودی: ${selectedProduct.quantity})`
                : placeholder
              }
            </span>
            <ChevronDown size={16} className="text-muted-foreground shrink-0" />
          </>
        )}
      </div>

      {/* Dropdown */}
      {isOpen && (
        <ul
          ref={listRef}
          className="absolute z-50 w-full mt-1 max-h-60 overflow-auto rounded-xl border border-border bg-background shadow-xl animate-fade-in"
        >
          {filteredProducts.length === 0 ? (
            <li className="px-4 py-3 text-sm text-muted-foreground text-center">
              محصولی یافت نشد
            </li>
          ) : (
            filteredProducts.map((product, index) => (
              <li
                key={product.id}
                onClick={() => handleSelect(product.id)}
                className={cn(
                  "px-3 py-2.5 sm:px-4 sm:py-3 text-sm cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-2",
                  index === highlightedIndex && "bg-primary/10 text-primary",
                  value === product.id && "bg-primary text-primary-foreground font-bold",
                  index !== highlightedIndex && value !== product.id && "hover:bg-muted"
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium break-words whitespace-normal leading-snug">{product.name}</span>
                  <span className={cn(
                    "text-[10px] sm:text-xs px-1.5 py-0.5 rounded shrink-0",
                    value === product.id ? "bg-primary-foreground/20 text-primary-foreground/80" : "bg-muted text-muted-foreground"
                  )}>
                    {product.sku}
                  </span>
                </div>
                <span className={cn(
                  "text-xs shrink-0 tabular-nums",
                  value === product.id ? "text-primary-foreground/70" : "text-muted-foreground"
                )}>
                  موجودی: {product.quantity}
                </span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
};
