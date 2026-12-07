import type * as React from "react";
import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, Search, TriangleAlert, X } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/src/components/ui/alert";
import { Card } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/src/components/ui/toggle-group";
import { Spinner } from "@/src/components/ui/spinner";
import { cn } from "@/src/lib/utils";

/* -------------------------------------------------------------------------- */
/* Status tones                                                               */
/* -------------------------------------------------------------------------- */

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

/** Tailwind classes per tone: text+background, and the status dot. */
export const toneClasses: Record<Tone, { soft: string; dot: string }> = {
  neutral: { soft: "bg-muted text-slate-700", dot: "bg-slate-400" },
  brand: { soft: "bg-accent text-accent-foreground", dot: "bg-primary" },
  success: { soft: "bg-success-soft text-success", dot: "bg-emerald-500" },
  warning: { soft: "bg-warning-soft text-warning", dot: "bg-amber-500" },
  danger: { soft: "bg-danger-soft text-red-700", dot: "bg-red-500" },
  info: { soft: "bg-info-soft text-info", dot: "bg-blue-500" },
};

export function StatusPill({ tone = "neutral", label, className }: { tone?: Tone; label: ReactNode; className?: string }) {
  const colors = toneClasses[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium leading-5",
        colors.soft,
        className,
      )}
    >
      <span className={cn("size-1.5 shrink-0 rounded-full", colors.dot)} />
      {label}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Layout                                                                     */
/* -------------------------------------------------------------------------- */

export function PageContainer({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6 md:gap-8 md:px-8 md:py-8", className)}>
      {children}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow ? <p className="mb-1 text-sm text-muted-foreground">{eyebrow}</p> : null}
        <h1 className="text-2xl font-semibold break-words md:text-[28px] md:leading-9">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  id,
  padded = true,
  className,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  id?: string;
  padded?: boolean;
  className?: string;
}) {
  const hasHeader = Boolean(title || action);
  return (
    <Card id={id} className={cn("gap-0 overflow-hidden py-0 shadow-xs scroll-mt-24", className)}>
      {hasHeader ? (
        <div className={cn("flex items-start justify-between gap-4 px-4 pt-[18px] sm:px-5", padded ? "pb-0" : "pb-4")}>
          <div className="min-w-0">
            {title ? <h2 className="text-base font-semibold">{title}</h2> : null}
            {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      {children ? (
        <div className={padded ? cn("px-4 pb-[18px] sm:px-5", hasHeader ? "pt-4" : "pt-[18px]") : undefined}>{children}</div>
      ) : null}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Data display                                                               */
/* -------------------------------------------------------------------------- */

export function StatCard({
  label,
  value,
  hint,
  icon,
  onClick,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  onClick?: () => void;
}) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "flex h-full w-full flex-col rounded-xl border bg-card p-[18px] text-left shadow-xs transition-colors",
        onClick && "hover:border-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      )}
    >
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon ? <span className="flex text-slate-400 [&_svg]:size-[18px]">{icon}</span> : null}
        <span className="truncate text-sm font-medium">{label}</span>
      </div>
      <div className="mt-2.5 text-[26px] font-semibold leading-tight tracking-tight tabular-nums">{value}</div>
      {hint ? <div className="mt-1 text-xs text-muted-foreground">{hint}</div> : null}
    </Comp>
  );
}

export function KeyValue({ label, value, icon }: { label: string; value?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      {icon ? <span className="flex pt-0.5 text-slate-400 [&_svg]:size-[18px]">{icon}</span> : null}
      <div className="min-w-0">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-sm font-medium break-words">{value || "Not provided"}</div>
      </div>
    </div>
  );
}

const iconBadgeSizes = {
  sm: "size-8 [&_svg]:size-4",
  md: "size-9 [&_svg]:size-[18px]",
  lg: "size-10 [&_svg]:size-5",
  xl: "size-12 [&_svg]:size-6",
};

export function IconBadge({
  children,
  tone = "brand",
  size = "md",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  size?: keyof typeof iconBadgeSizes;
  className?: string;
}) {
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-lg", toneClasses[tone].soft, iconBadgeSizes[size], className)}>
      {children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* States                                                                     */
/* -------------------------------------------------------------------------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
}: {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-2 px-4 text-center", compact ? "py-6" : "py-10")}>
      {icon ? (
        <IconBadge tone="neutral" size="lg" className="mb-1">
          {icon}
        </IconBadge>
      ) : null}
      <p className="text-sm font-semibold">{title}</p>
      {description ? <p className="max-w-sm text-sm text-muted-foreground">{description}</p> : null}
      {action ? <div className="pt-2">{action}</div> : null}
    </div>
  );
}

export function LoadingState({ label, fullPage = false }: { label: string; fullPage?: boolean }) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-center justify-center gap-3 text-sm text-muted-foreground",
        fullPage ? "min-h-dvh flex-col" : "py-8",
      )}
    >
      <Spinner className={cn("text-primary", fullPage ? "size-6" : "size-4")} />
      {label}
    </div>
  );
}

/** A list row container with consistent spacing and dividers. */
export function RowList({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y [&>*]:py-3.5 [&>*:first-child]:pt-1 [&>*:last-child]:pb-0.5">{children}</div>
  );
}

/* -------------------------------------------------------------------------- */
/* Notices (inline alerts)                                                    */
/* -------------------------------------------------------------------------- */

export type Severity = "error" | "success" | "warning" | "info";

const severityStyles: Record<Severity, { className: string; icon: ReactNode }> = {
  error: { className: "border-red-200 bg-danger-soft text-red-800 [&>svg]:text-red-600", icon: <CircleAlert /> },
  success: { className: "border-emerald-200 bg-success-soft text-emerald-800 [&>svg]:text-success", icon: <CircleCheck /> },
  warning: { className: "border-amber-200 bg-warning-soft text-amber-900 [&>svg]:text-warning", icon: <TriangleAlert /> },
  info: { className: "border-blue-200 bg-info-soft text-blue-900 [&>svg]:text-info", icon: <Info /> },
};

export function Notice({
  severity = "info",
  title,
  children,
  action,
  onDismiss,
  className,
}: {
  severity?: Severity;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}) {
  const style = severityStyles[severity];
  return (
    <Alert role={severity === "error" ? "alert" : "status"} className={cn(style.className, onDismiss && "pr-10", className)}>
      {onDismiss ? (
        <button
          type="button"
          aria-label="Dismiss"
          onClick={onDismiss}
          className="absolute top-2.5 right-2.5 rounded-sm p-0.5 opacity-60 outline-none hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-4" />
        </button>
      ) : null}
      {style.icon}
      {title ? <AlertTitle>{title}</AlertTitle> : null}
      {children ? <AlertDescription className="text-current/90">{children}</AlertDescription> : null}
      {action ? <div className="col-start-2 mt-2">{action}</div> : null}
    </Alert>
  );
}

/* -------------------------------------------------------------------------- */
/* Filters                                                                    */
/* -------------------------------------------------------------------------- */

export function SearchInput({ className, ...props }: Omit<React.ComponentProps<typeof Input>, "type">) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
      <Input type="search" className="pl-9" {...props} />
    </div>
  );
}

/** Single-choice segmented filter. */
export function SegmentedFilter<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<{ value: T; label: ReactNode }>;
  label: string;
  className?: string;
}) {
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      value={value}
      onValueChange={(next) => next && onChange(next as T)}
      aria-label={label}
      className={cn("shrink-0", className)}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className="px-3 whitespace-nowrap text-muted-foreground data-[state=on]:bg-accent data-[state=on]:font-semibold data-[state=on]:text-accent-foreground"
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

/* -------------------------------------------------------------------------- */
/* Forms                                                                      */
/* -------------------------------------------------------------------------- */

/** A label, a control and an optional hint, stacked. */
export function FormField({
  id,
  label,
  hint,
  className,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
