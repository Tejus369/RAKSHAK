import { cn } from "../../lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const badgeVariants = cva(
  "inline-flex items-center rounded-md px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-widest transition-colors",
  {
    variants: {
      variant: {
        default: "bg-cyan/15 text-cyan border border-cyan/20",
        destructive: "bg-crimson/15 text-crimson border border-crimson/20",
        success: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20",
        warning: "bg-yellow-500/15 text-yellow-400 border border-yellow-500/20",
        outline: "border border-white/20 text-muted",
        live: "bg-cyan/15 text-cyan border border-cyan/30 animate-pulse-fast",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
