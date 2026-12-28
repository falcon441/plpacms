import { useState, type ComponentProps } from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@shared/components/ui/button";
import { Calendar } from "@shared/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@shared/components/ui/popover";

/** "2026-12-26" as that day in local time. */
const toDate = (value: string) => { const [y, m, d] = value.split("-").map(Number); return new Date(y!, m! - 1, d); };
const toValue = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, "0")).join("-");

interface Props extends Omit<ComponentProps<"button">, "name" | "value" | "defaultValue"> {
  name: string;
  defaultValue: string;
  /** Last day that can be picked. */
  max: string;
}

/** shadcn date picker. The form reads the day from the hidden input, as "2026-12-26". */
export function DateField({ name, defaultValue, max, ...trigger }: Props) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const last = toDate(max);
  return (
    <>
      <input type="hidden" name={name} value={value} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button {...trigger} variant="outline" className="w-full justify-between px-3 font-normal focus-visible:outline-none">
            {toDate(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
            <CalendarDays className="size-5 text-muted-foreground" aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar mode="single" required captionLayout="dropdown" startMonth={new Date(last.getFullYear() - 10, 0)} endMonth={last}
            selected={toDate(value)} defaultMonth={toDate(value)} disabled={{ after: last }} className="[--cell-size:--spacing(10)]"
            onSelect={(day) => { setValue(toValue(day)); setOpen(false); }} />
        </PopoverContent>
      </Popover>
    </>
  );
}
