import { useEffect, useState } from 'react';
import { CheckCircle2, Mail, XCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import StatusBadge from '@/components/StatusBadge';
import { useToast } from '@/hooks/use-toast';
import { api, errorMessage } from '@/lib/api';
import { fmtDate, money, type Invoice } from '@/lib/billing';

type Mode = 'view' | 'confirm' | 'reject';

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium text-foreground">{value || '-'}</span>
    </div>
  );
}

/** Details of one invoice, with the actions the super admin can take on it. */
export default function InvoiceDialog({
  invoice,
  onClose,
  onChanged,
}: {
  invoice: Invoice | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [mode, setMode] = useState<Mode>('view');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    setMode('view');
    setReference(invoice?.paymentReference ?? '');
    setNote('');
    setReason('');
  }, [invoice?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!invoice) return null;
  const pending = invoice.status === 'PENDING';

  const run = async (
    key: string,
    request: () => Promise<{ data: { message: string } }>,
    closeAfter = true,
  ) => {
    setBusy(key);
    try {
      const res = await request();
      toast({ title: res.data.message });
      onChanged();
      if (closeAfter) onClose();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Action failed', description: errorMessage(error) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg border-border bg-card">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 font-display text-foreground">
            {invoice.number}
            <StatusBadge status={invoice.status} />
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2 rounded-md bg-muted p-3 text-sm">
          <Row label="Pharmacy" value={invoice.pharmacy.name} />
          <Row label="Plan" value={`${invoice.planName} (${invoice.billingCycle === 'YEARLY' ? 'yearly' : 'monthly'})`} />
          <Row label="Amount" value={money(invoice.amount, invoice.currency)} />
          <Row label="Requested by" value={invoice.requestedByRole === 'ADMIN' ? 'Super admin' : 'The client'} />
          <Row label="Issued" value={fmtDate(invoice.issuedAt)} />
          {invoice.paidAt && <Row label="Paid" value={fmtDate(invoice.paidAt)} />}
          {invoice.paymentMethod && (
            <Row label="Payment" value={invoice.paymentMethod === 'COMPLIMENTARY' ? 'Complimentary (no charge)' : 'Confirmed by super admin'} />
          )}
        </div>

        <div className="space-y-2 rounded-md bg-muted p-3 text-sm">
          <p className="text-xs font-medium text-muted-foreground">Payment reference from the client</p>
          {invoice.paymentReference ? (
            <>
              <p className="font-medium text-foreground">{invoice.paymentReference}</p>
              {invoice.paymentNote && <p className="text-muted-foreground">{invoice.paymentNote}</p>}
              <p className="text-xs text-muted-foreground">Sent {fmtDate(invoice.paymentReferenceAt)}</p>
            </>
          ) : (
            <p className="text-muted-foreground">The client has not entered one yet.</p>
          )}
        </div>

        {invoice.notes && <p className="text-sm text-muted-foreground">Note: {invoice.notes}</p>}
        {invoice.rejectionReason && (
          <p className="text-sm text-destructive">Rejected: {invoice.rejectionReason}</p>
        )}

        {pending && mode === 'view' && (
          <div className="flex flex-wrap gap-2 pt-1">
            <Button className="flex-1 gap-1.5" onClick={() => setMode('confirm')}>
              <CheckCircle2 className="h-4 w-4" /> Confirm payment
            </Button>
            <Button variant="destructive" className="flex-1 gap-1.5" onClick={() => setMode('reject')}>
              <XCircle className="h-4 w-4" /> Reject
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full gap-1.5 text-muted-foreground"
              disabled={busy === 'resend'}
              onClick={() => run('resend', () => api.post(`/admin/transactions/${invoice.id}/resend`), false)}
            >
              <Mail className="h-3.5 w-3.5" /> {busy === 'resend' ? 'Sending...' : 'Send the invoice email again'}
            </Button>
          </div>
        )}

        {pending && mode === 'confirm' && (
          <div className="space-y-3 border-t border-border pt-4">
            <p className="text-sm text-foreground">
              Confirming moves {invoice.pharmacy.name} to {invoice.planName} straight away and emails them a receipt.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="ref" className="text-sm text-muted-foreground">Payment reference</Label>
              <Input
                id="ref"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Mobile money or bank transaction ID"
                className="border-border bg-muted"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="note" className="text-sm text-muted-foreground">Note (optional)</Label>
              <Input id="note" value={note} onChange={(e) => setNote(e.target.value)} className="border-border bg-muted" />
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setMode('view')}>Back</Button>
              <Button
                className="flex-1"
                disabled={busy === 'confirm'}
                onClick={() =>
                  run('confirm', () =>
                    api.post(`/admin/transactions/${invoice.id}/confirm`, {
                      ...(reference.trim() ? { paymentReference: reference.trim() } : {}),
                      ...(note.trim() ? { note: note.trim() } : {}),
                    }),
                  )
                }
              >
                {busy === 'confirm' ? 'Confirming...' : `Confirm ${money(invoice.amount, invoice.currency)} received`}
              </Button>
            </div>
          </div>
        )}

        {pending && mode === 'reject' && (
          <div className="space-y-3 border-t border-border pt-4">
            <div className="space-y-1.5">
              <Label htmlFor="reason" className="text-sm text-muted-foreground">
                Reason. The client sees this in an email.
              </Label>
              <Textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="For example: We did not receive a payment with this reference."
                className="border-border bg-muted"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setMode('view')}>Back</Button>
              <Button
                variant="destructive"
                className="flex-1"
                disabled={!reason.trim() || busy === 'reject'}
                onClick={() => run('reject', () => api.post(`/admin/transactions/${invoice.id}/reject`, { reason: reason.trim() }))}
              >
                {busy === 'reject' ? 'Rejecting...' : 'Reject invoice'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
