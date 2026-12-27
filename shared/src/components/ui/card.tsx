import type { ComponentProps } from "react";
import { cn } from "@shared/lib/utils";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("rounded-md border border-card-border bg-card px-4 py-[18px] md:px-[26px] md:py-[22px]", className)} {...props} />;
}
