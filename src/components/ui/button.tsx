import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// shadcn/ui-style button in the NenyaHome pill language (one radius/shadow scale).
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-wood disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-ink text-white shadow-soft hover:bg-black hover:-translate-y-0.5",
        wood: "bg-wood text-white shadow-soft hover:bg-wooddark hover:-translate-y-0.5",
        outline: "border-2 border-ink bg-transparent text-ink hover:bg-ink hover:text-white",
        white: "bg-white text-ink shadow-soft hover:-translate-y-0.5",
        ghost: "text-ink hover:bg-mist",
        mist: "bg-mist text-ink hover:bg-neutral-200",
      },
      size: {
        default: "h-11 px-6 text-sm",
        sm: "h-9 px-4 text-[13px]",
        lg: "h-[52px] px-8 text-[15px]",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild, children, ...props }, ref) => {
  const cls = cn(buttonVariants({ variant, size }), className);
  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<{ className?: string }>;
    return React.cloneElement(child, { className: cn(cls, child.props.className) });
  }
  return (
    <button ref={ref} className={cls} {...props}>{children}</button>
  );
});
Button.displayName = "Button";
export { Button, buttonVariants };
