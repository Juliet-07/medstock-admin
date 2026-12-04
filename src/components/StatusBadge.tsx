import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const statusStyles: Record<string, string> = {
  PENDING: "bg-warning/15 text-warning border-warning/25",
  APPROVED: "bg-success/15 text-success border-success/25",
  REJECTED: "bg-destructive/15 text-destructive border-destructive/25",
  ACTIVE: "bg-success/15 text-success border-success/25",
  INACTIVE: "bg-muted text-muted-foreground border-border",
  PAID: "bg-success/15 text-success border-success/25",
  TRIAL: "bg-warning/15 text-warning border-warning/25",
  EXPIRED: "bg-destructive/15 text-destructive border-destructive/25",
  CANCELLED: "bg-muted text-muted-foreground border-border",
  SUSPENDED: "bg-destructive/15 text-destructive border-destructive/25",
  "in-stock": "bg-success/15 text-success border-success/25",
  "low-stock": "bg-warning/15 text-warning border-warning/25",
  expired: "bg-destructive/15 text-destructive border-destructive/25",
};

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
        statusStyles[status] || "bg-muted text-muted-foreground border-border",
        className,
      )}
    >
      {status}
    </span>
  );
}
