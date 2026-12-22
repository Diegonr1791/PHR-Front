import { cva, type VariantProps } from "class-variance-authority";
import { CircleAlert, Info } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const alertVariants = cva(
  "flex items-start gap-2.5 rounded-md border px-3.5 py-3 text-sm text-foreground [&>svg]:mt-px [&>svg]:size-[18px] [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        destructive: "border-destructive/30 bg-destructive/5 [&>svg]:text-destructive",
        warning: "border-warning/30 bg-warning/5 [&>svg]:text-warning",
      },
    },
    defaultVariants: { variant: "destructive" },
  },
);

/** Aviso con ícono y texto: el color nunca es la única señal. */
function Alert({
  className,
  variant,
  children,
  ...props
}: ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  const Icon = variant === "warning" ? Info : CircleAlert;
  return (
    <div role="alert" className={cn(alertVariants({ variant }), className)} {...props}>
      <Icon aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export { Alert };
