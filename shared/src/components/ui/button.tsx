import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@shared/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-sm text-base font-semibold transition-colors disabled:opacity-60",
  {
    variants: {
      variant: {
        default: "border border-primary bg-primary text-primary-foreground hover:bg-primary-hover",
        outline: "border border-input bg-background text-foreground hover:bg-muted",
        link: "justify-start text-left font-normal text-primary underline decoration-1 underline-offset-[3px] hover:decoration-2",
        ghost: "text-muted-foreground hover:bg-sidebar-hover hover:text-foreground",
      },
      size: { default: "min-h-[var(--control-h,46px)] px-5 py-[var(--control-y,9px)]", lg: "min-h-[50px] px-5 py-[9px]", inline: "py-1", none: "", icon: "size-[38px]" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild, type = "button", ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size: size ?? (variant === "link" ? "inline" : undefined) }), className)} {...(asChild ? {} : { type })} {...props} />;
}
