import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap text-xs font-semibold uppercase tracking-widest transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan/50 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-cyan text-midnight hover:bg-cyan/90 shadow-lg shadow-cyan/20",
        destructive: "bg-crimson text-white hover:bg-crimson/90 shadow-lg shadow-crimson/20",
        outline: "border border-cyan/30 text-cyan hover:bg-cyan/10 hover:border-cyan/60",
        ghost: "text-muted hover:text-white hover:bg-white/5",
        secondary: "bg-card text-white border border-white/10 hover:bg-white/10",
      },
      size: {
        default: "h-10 px-6 rounded-md",
        sm: "h-8 px-4 rounded-md text-[0.65rem]",
        lg: "h-12 px-8 rounded-lg text-sm",
        icon: "h-10 w-10 rounded-md",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
});
Button.displayName = "Button";

export { Button, buttonVariants };
