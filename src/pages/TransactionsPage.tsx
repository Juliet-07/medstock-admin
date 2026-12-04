import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import StatusBadge from '@/components/StatusBadge';
import InvoiceDialog from '@/components/billing/InvoiceDialog';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import { fmtDate, money, type Invoice } from '@/lib/billing';

const STATUSES = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Awaiting payment' },
  { value: 'PAID', label: 'Paid' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

interface Summary {
  pendingCount: number;
  paidCount: number;
  rejectedCount: number;
  pendingAmount: { USD: number; RWF: number };
  collectedThisMonth: { USD: number; RWF: number };
}

function amounts(a?: { USD: number; RWF: number }) {
  if (!a) return '-';
  const parts = [a.USD ? money(a.USD, 'USD') : null, a.RWF ? money(a.RWF, 'RWF') : null].filter(Boolean);
  return parts.length ? parts.join(' + ') : '0';
}

export default function TransactionsPage() {
  const isMobile = useIsMobile();
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Invoice | null>(null);

  const summary = useQuery({
    queryKey: ['transactions-summary'],
    queryFn: async () => (await api.get<Summary>('/admin/transactions/summary')).data,
  });

  const list = useQuery({
    queryKey: ['transactions', status, search, from, to, page],
    queryFn: async () =>
      (
        await api.get<{ items: Invoice[]; total: number; page: number; limit: number }>('/admin/transactions', {
          params: { status, search: search || undefined, from: from || undefined, to: to || undefined, page, limit: 15 },
        })
      ).data,
    placeholderData: (prev) => prev,
  });

  const refresh = () => {
    summary.refetch();
    list.refetch();
  };
  const reset = (fn: () => void) => {
    fn();
    setPage(1);
  };

  const items = list.data?.items ?? [];
  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / 15));

  const cards = [
    { label: 'Awaiting payment', value: String(summary.data?.pendingCount ?? '-'), hint: amounts(summary.data?.pendingAmount), accent: 'text-warning' },
    { label: 'Collected this month', value: amounts(summary.data?.collectedThisMonth), hint: 'Confirmed payments only', accent: 'text-success' },
    { label: 'Paid invoices', value: String(summary.data?.paidCount ?? '-'), hint: 'All time, includes complimentary', accent: 'text-foreground' },
    { label: 'Rejected', value: String(summary.data?.rejectedCount ?? '-'), hint: 'Payment could not be matched', accent: 'text-foreground' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">Transactions</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every invoice sent to a client. A plan changes only after you confirm the payment here.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {cards.map((c, i) => (
          <motion.div key={c.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-card p-4 lg:p-5">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className={cn('mt-1 break-words text-lg font-bold lg:text-xl', c.accent)}>{c.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{c.hint}</p>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
          {STATUSES.map((s) => (
            <button
              key={s.value}
              aria-pressed={status === s.value}
              onClick={() => reset(() => setStatus(s.value))}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                status === s.value ? 'border-primary bg-primary/15 text-primary' : 'border-border text-muted-foreground hover:text-foreground',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => reset(() => setSearch(e.target.value))}
              placeholder="Invoice, pharmacy or reference"
              aria-label="Search transactions"
              className="w-64 border-border bg-muted pl-8"
            />
          </div>
          <Input type="date" aria-label="From date" value={from} onChange={(e) => reset(() => setFrom(e.target.value))} className="w-36 border-border bg-muted" />
          <Input type="date" aria-label="To date" value={to} onChange={(e) => reset(() => setTo(e.target.value))} className="w-36 border-border bg-muted" />
        </div>
      </div>

      {list.isError ? (
        <div className="space-y-3 py-12 text-center">
          <p className="text-sm text-destructive">Failed to load transactions.</p>
          <Button variant="outline" size="sm" onClick={() => list.refetch()}>Retry</Button>
        </div>
      ) : list.isLoading ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Loading transactions...</p>
      ) : isMobile ? (
        <div className="space-y-3">
          {items.length === 0 && <p className="py-12 text-center text-sm text-muted-foreground">No transactions match these filters.</p>}
          {items.map((inv) => (
            <button key={inv.id} onClick={() => setSelected(inv)} className="glass-card block w-full space-y-1.5 p-4 text-left">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-foreground">{inv.pharmacy.name}</p>
                <StatusBadge status={inv.status} />
              </div>
              <p className="text-xs text-muted-foreground">{inv.number} · {inv.planName}</p>
              <p className="text-sm font-semibold text-foreground">{money(inv.amount, inv.currency)}</p>
            </button>
          ))}
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">Invoice</TableHead>
                <TableHead className="text-muted-foreground">Pharmacy</TableHead>
                <TableHead className="text-muted-foreground">Plan</TableHead>
                <TableHead className="text-muted-foreground">Amount</TableHead>
                <TableHead className="text-muted-foreground">Client reference</TableHead>
                <TableHead className="text-muted-foreground">Date</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-12 text-center text-muted-foreground">
                    No transactions match these filters.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((inv) => (
                  <TableRow key={inv.id} className="cursor-pointer border-border" onClick={() => setSelected(inv)}>
                    <TableCell className="whitespace-nowrap font-medium text-foreground">{inv.number}</TableCell>
                    <TableCell className="text-foreground">{inv.pharmacy.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {inv.planName} <span className="text-xs">({inv.billingCycle === 'YEARLY' ? 'yearly' : 'monthly'})</span>
                    </TableCell>
                    <TableCell className="text-foreground">
                      {inv.paymentMethod === 'COMPLIMENTARY' ? 'Complimentary' : money(inv.amount, inv.currency)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {inv.paymentReference ?? (inv.status === 'PENDING' ? 'Not sent yet' : '-')}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{fmtDate(inv.createdAt)}</TableCell>
                    <TableCell><StatusBadge status={inv.status} /></TableCell>
                    <TableCell>
                      <Button variant={inv.status === 'PENDING' ? 'default' : 'ghost'} size="sm" onClick={(e) => { e.stopPropagation(); setSelected(inv); }}>
                        {inv.status === 'PENDING' ? 'Review' : 'View'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-end gap-3 text-sm text-muted-foreground">
          <span>Page {page} of {pages}</span>
          <Button variant="outline" size="icon" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" aria-label="Next page" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      <InvoiceDialog invoice={selected} onClose={() => setSelected(null)} onChanged={refresh} />
    </div>
  );
}
