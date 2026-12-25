import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "cn";

export const inputClass =
  "min-h-12 w-full min-w-0 rounded-md border-2 border-input bg-surface px-3.5 text-[1.0625rem] text-foreground transition-colors duration-150 placeholder:text-muted-foreground hover:border-foreground aria-invalid:border-destructive aria-invalid:bg-destructive-tint";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <InputPrimitive data-slot="input" className={cn(inputClass, className)} {...props} />;
}
