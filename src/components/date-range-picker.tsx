"use client";

import * as React from "react";
import { format, addDays } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";

export type DateRange = { from: Date | undefined; to: Date | undefined };

export function DateRangePicker({
  value,
  onChange,
  months = 2,
  label = "Pick a date range",
}: {
  value: DateRange;
  onChange: (next: DateRange) => void;
  months?: number;
  label?: string;
}) {
  const text =
    value?.from && value?.to
      ? `${format(value.from, "dd MMM yyyy")} – ${format(value.to, "dd MMM yyyy")}`
      : label;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">{text}</Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          numberOfMonths={months}
          selected={value as any}
          onSelect={(r: any) => onChange(r)}
          // Optional: default to last 30 days if user clears
          defaultMonth={value?.to ?? new Date()}
        />
      </PopoverContent>
    </Popover>
  );
}

// Small helper you can reuse if needed
export function defaultLast30Days(): DateRange {
  return { from: addDays(new Date(), -29), to: new Date() };
}
