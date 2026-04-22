import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';
import {
  format,
  getMonth,
  getYear,
  getDate,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  addMonths,
  subMonths,
  isSameDay,
  isSameMonth,
  startOfWeek,
  endOfWeek,
  isWithinInterval,
  isBefore,
  isAfter,
} from 'date-fns-jalali';

const AFGHAN_MONTHS = [
  'حمل', 'ثور', 'جوزا', 'سرطان', 'اسد', 'سنبله',
  'میزان', 'عقرب', 'قوس', 'جدی', 'دلو', 'حوت'
];

const WEEKDAYS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

interface DateRange {
  from?: Date;
  to?: Date;
}

interface AfghanCalendarProps {
  mode?: 'single' | 'range';
  selected?: Date | DateRange;
  onSelect?: (value: any) => void;
  numberOfMonths?: number;
  className?: string;
}

export function AfghanCalendar({
  mode = 'single',
  selected,
  onSelect,
  numberOfMonths = 1,
  className,
}: AfghanCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    if (mode === 'range' && selected && (selected as DateRange).from) {
      return (selected as DateRange).from!;
    }
    if (mode === 'single' && selected instanceof Date) {
      return selected;
    }
    return new Date();
  });

  const months = useMemo(() => {
    const result = [];
    for (let i = 0; i < numberOfMonths; i++) {
      const monthDate = addMonths(currentMonth, i);
      const monthStart = startOfMonth(monthDate);
      const monthEnd = endOfMonth(monthDate);
      const weekStart = startOfWeek(monthStart, { weekStartsOn: 6 }); // Saturday
      const weekEnd = endOfWeek(monthEnd, { weekStartsOn: 6 });
      const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

      result.push({
        date: monthDate,
        year: getYear(monthDate),
        month: getMonth(monthDate),
        monthName: AFGHAN_MONTHS[getMonth(monthDate)],
        days,
        monthStart,
        monthEnd,
      });
    }
    return result;
  }, [currentMonth, numberOfMonths]);

  const isSelected = (day: Date) => {
    if (mode === 'single' && selected instanceof Date) {
      return isSameDay(day, selected);
    }
    if (mode === 'range') {
      const range = selected as DateRange;
      if (range?.from && isSameDay(day, range.from)) return true;
      if (range?.to && isSameDay(day, range.to)) return true;
    }
    return false;
  };

  const isInRange = (day: Date) => {
    if (mode !== 'range') return false;
    const range = selected as DateRange;
    if (!range?.from || !range?.to) return false;
    return isWithinInterval(day, { start: range.from, end: range.to }) && !isSameDay(day, range.from) && !isSameDay(day, range.to);
  };

  const isRangeStart = (day: Date) => {
    if (mode !== 'range') return false;
    const range = selected as DateRange;
    return range?.from ? isSameDay(day, range.from) : false;
  };

  const isRangeEnd = (day: Date) => {
    if (mode !== 'range') return false;
    const range = selected as DateRange;
    return range?.to ? isSameDay(day, range.to) : false;
  };

  const handleDayClick = (day: Date) => {
    if (mode === 'single') {
      onSelect?.(day);
    } else if (mode === 'range') {
      const range = selected as DateRange;
      if (!range?.from || (range.from && range.to)) {
        // Start new range
        onSelect?.({ from: day, to: undefined });
      } else {
        // Complete the range
        if (isBefore(day, range.from)) {
          onSelect?.({ from: day, to: range.from });
        } else {
          onSelect?.({ from: range.from, to: day });
        }
      }
    }
  };

  const isToday = (day: Date) => isSameDay(day, new Date());

  return (
    <div className={cn("p-3 pointer-events-auto", className)} onClick={(e) => e.stopPropagation()}>
      <div className="flex flex-col sm:flex-row gap-4">
        {months.map((month, monthIndex) => (
          <div key={monthIndex} className="space-y-4">
            {/* Caption */}
            <div className="flex justify-center pt-1 relative items-center">
              {monthIndex === 0 && (
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setCurrentMonth(subMonths(currentMonth, 1)); }}
                  className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 absolute right-1 pointer-events-auto'
                  )}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
              <span className="text-sm font-medium font-inter">
                {month.monthName} {month.year}
              </span>
              {monthIndex === months.length - 1 && (
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setCurrentMonth(addMonths(currentMonth, 1)); }}
                  className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 absolute left-1 pointer-events-auto'
                  )}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Weekday headers */}
            <div className="flex">
              {WEEKDAYS.map((day) => (
                <div key={day} className="text-muted-foreground rounded-md w-9 font-normal text-[0.8rem] text-center">
                  {day}
                </div>
              ))}
            </div>

            {/* Days grid */}
            <div>
              {Array.from({ length: Math.ceil(month.days.length / 7) }, (_, weekIndex) => (
                <div key={weekIndex} className="flex w-full mt-2">
                  {month.days.slice(weekIndex * 7, (weekIndex + 1) * 7).map((day, dayIndex) => {
                    const isOutside = !isSameMonth(day, month.date);
                    const daySelected = isSelected(day);
                    const inRange = isInRange(day);
                    const rangeStart = isRangeStart(day);
                    const rangeEnd = isRangeEnd(day);
                    const today = isToday(day);

                    return (
                      <div
                        key={dayIndex}
                        className={cn(
                          'h-9 w-9 text-center text-sm p-0 relative',
                          inRange && 'bg-accent',
                          rangeStart && 'rounded-r-md bg-accent',
                          rangeEnd && 'rounded-l-md bg-accent',
                        )}
                      >
                        <button
                          type="button"
                          onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDayClick(day); }}
                          className={cn(
                            'inline-flex items-center justify-center rounded-md text-sm font-normal transition-colors',
                            'h-9 w-9 p-0 font-inter pointer-events-auto cursor-pointer',
                            'hover:bg-accent hover:text-accent-foreground',
                            daySelected && 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground',
                            today && !daySelected && 'bg-accent text-accent-foreground',
                            isOutside && 'text-muted-foreground opacity-50',
                            inRange && 'bg-accent text-accent-foreground rounded-none',
                          )}
                        >
                          {getDate(day)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
