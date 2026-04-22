import { useState } from 'react';
import { CalendarIcon, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { AfghanCalendar } from '@/components/AfghanCalendar';
import { formatPersianDate } from '@/lib/formatters';
import { cn } from '@/lib/utils';

interface AfghanDatePickerProps {
  value: string; // ISO date string (YYYY-MM-DD) or empty
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  clearable?: boolean;
}

export function AfghanDatePicker({ value, onChange, placeholder = 'انتخاب تاریخ', className, clearable = true }: AfghanDatePickerProps) {
  const [open, setOpen] = useState(false);

  const selectedDate = value ? new Date(value) : undefined;

  const handleSelect = (date: Date) => {
    const iso = date.toISOString().split('T')[0];
    onChange(iso);
    setOpen(false);
  };

  return (
    <div className={cn("relative", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              "input-enterprise text-sm flex items-center justify-between gap-2 w-full cursor-pointer",
              !value && "text-muted-foreground"
            )}
          >
            <span className="truncate">
              {value ? formatPersianDate(value) : placeholder}
            </span>
            <CalendarIcon size={14} className="text-muted-foreground shrink-0" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <AfghanCalendar
            mode="single"
            selected={selectedDate}
            onSelect={handleSelect}
          />
        </PopoverContent>
      </Popover>
      {clearable && value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute left-8 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
