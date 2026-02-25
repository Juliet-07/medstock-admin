import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const statusStyles: Record<string, string> = {
  pending: 'bg-warning/15 text-warning border-warning/25',
  approved: 'bg-success/15 text-success border-success/25',
  rejected: 'bg-destructive/15 text-destructive border-destructive/25',
  active: 'bg-success/15 text-success border-success/25',
  inactive: 'bg-muted text-muted-foreground border-border',
  suspended: 'bg-destructive/15 text-destructive border-destructive/25',
  'in-stock': 'bg-success/15 text-success border-success/25',
  'low-stock': 'bg-warning/15 text-warning border-warning/25',
  expired: 'bg-destructive/15 text-destructive border-destructive/25',
};

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize',
        statusStyles[status] || 'bg-muted text-muted-foreground border-border',
        className
      )}
    >
      {status}
    </span>
  );
}
