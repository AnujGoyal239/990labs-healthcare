import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const variants = cva(
  "inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-md border-2 border-transparent px-5 text-center text-[1.0625rem] leading-tight font-bold transition-[background-color,border-color,transform] duration-150 select-none active:scale-[0.98] aria-disabled:cursor-progress [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover",
        outline: "bg-tint-strong text-foreground hover:bg-[color-mix(in_oklch,var(--tint-strong),var(--text)_12%)]",
        ghost: "text-brand-text hover:bg-tint",
        link: "min-h-11 px-0 text-brand-text underline underline-offset-4 hover:decoration-2",
      },
      size: { default: "", sm: "min-h-11 px-3.5 text-base", wide: "w-full" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

/** Joined with cn so that a variant's border replaces the base one, also on plain links. */
const buttonVariants = (p?: VariantProps<typeof variants> & { className?: string }) => cn(variants({ variant: p?.variant, size: p?.size }), p?.className);

function Button({ className, variant, size, ...props }: ButtonPrimitive.Props & VariantProps<typeof variants>) {
  return <ButtonPrimitive data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { Button, buttonVariants };
