import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CalendarPlus, Repeat } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import StatusBadge from '@/components/StatusBadge';
import InvoiceDialog from '@/components/billing/InvoiceDialog';
import { useToast } from '@/hooks/use-toast';
import { api, errorMessage } from '@/lib/api';
import {
  fmtDate, limitText, money, priceFor,
  type BillingCycle, type Currency, type Invoice, type Limits, type Plan,
} from '@/lib/billing';
import { cn } from '@/lib/utils';

interface Summary {
  status: 'TRIAL' | 'ACTIVE' | 'EXPIRED';
  locked: boolean;
  isTrial: boolean;
  plan: Plan;
  billingCycle: BillingCycle | null;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  daysLeft: number;
  limits: Limits;
  usage: { staff: number; branches: number; medicines: number };
  intendedPlan: Plan | null;
  networkQuote: { message?: string; staff?: number; branches?: number; requestedAt?: string } | null;
}

interface Payload {
  pharmacy: { id: string; name: string; status: string };
  subscription: Summary | null;
  invoices: Invoice[];
  plans: Plan[];
}

function Meter({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const over = limit !== null && used > limit;
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className={cn('font-medium', over ? 'text-destructive' : 'text-foreground')}>
          {used} of {limitText(limit)}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-muted" role="progressbar" aria-label={label} aria-valuenow={used} aria-valuemax={limit ?? undefined}>
        <div className={cn('h-full rounded-full', over || pct >= 100 ? 'bg-destructive' : pct >= 80 ? 'bg-warning' : 'bg-primary')} style={{ width: limit === null ? '8%' : `${pct}%` }} />
      </div>
    </div>
  );
}

function ChangePlanDialog({
  pharmacyId, pharmacyName, plans, current, onClose, onDone,
}: {
  pharmacyId: string; pharmacyName: string; plans: Plan[]; current: Summary | null;
  onClose: () => void; onDone: () => void;
}) {
  const { toast } = useToast();
  const choices = plans.filter((p) => !p.isTrial && (p.isActive || p.id === current?.plan.id));
  const preferred = current?.intendedPlan && choices.find((p) => p.id === current.intendedPlan!.id);

  const [planId, setPlanId] = useState((preferred ?? choices[0])?.id ?? '');
  const [cycle, setCycle] = useState<BillingCycle>('MONTHLY');
  const [currency, setCurrency] = useState<Currency>('RWF');
  const [mode, setMode] = useState<'INVOICE' | 'ACTIVATE_NOW'>('INVOICE');
  const [paymentStatus, setPaymentStatus] = useState<'PAID' | 'COMPLIMENTARY'>('PAID');
  const [amount, setAmount] = useState<string | null>(null);
  const [months, setMonths] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const plan = choices.find((p) => p.id === planId);
  const base = current?.plan.id === planId ? current.limits : plan?.limits;
  const [limits, setLimits] = useState<{ staff: string; branches: string; medicines: string; su: boolean; bu: boolean; mu: boolean }>({
    staff: '', branches: '', medicines: '', su: true, bu: true, mu: true,
  });
  useEffect(() => {
    if (!base) return;
    setLimits({
      staff: String(base.maxStaff ?? ''), branches: String(base.maxBranches ?? ''), medicines: String(base.maxMedicines ?? ''),
      su: base.maxStaff === null, bu: base.maxBranches === null, mu: base.maxMedicines === null,
    });
  }, [planId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!plan) {
    return (
      <Dialog open onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="border-border bg-card">
          <DialogTitle className="text-foreground">No paid plans yet</DialogTitle>
          <DialogDescription>Create a paid plan on the Plans page first.</DialogDescription>
        </DialogContent>
      </Dialog>
    );
  }

  const complimentary = mode === 'ACTIVATE_NOW' && paymentStatus === 'COMPLIMENTARY';
  const defaultAmount = priceFor(plan, currency, cycle);
  const amountValue = amount ?? String(defaultAmount);
  const amountNumber = Number(amountValue);
  const valid = complimentary || (amountValue.trim() !== '' && amountNumber > 0);

  const submit = async () => {
    setSaving(true);
    try {
      const res = await api.post(`/admin/pharmacies/${pharmacyId}/subscription/change-plan`, {
        planId, billingCycle: cycle, currency, mode,
        ...(mode === 'ACTIVATE_NOW' ? { paymentStatus } : {}),
        ...(!complimentary ? { amount: amountNumber } : {}),
        ...(months.trim() ? { durationMonths: Number(months) } : {}),
        ...(plan.isCustom
          ? {
              customLimits: {
                maxStaff: limits.su ? null : Number(limits.staff),
                maxBranches: limits.bu ? null : Number(limits.branches),
                maxMedicines: limits.mu ? null : Number(limits.medicines),
              },
            }
          : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      toast({ title: res.data.message });
      onDone();
      onClose();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Could not change the plan', description: errorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  const outcome =
    mode === 'INVOICE'
      ? `An invoice for ${money(amountNumber || 0, currency)} is emailed to the manager. ${pharmacyName} moves to ${plan.name} after you confirm the payment in Transactions.`
      : complimentary
        ? `${pharmacyName} moves to ${plan.name} now at no charge. This is recorded in Transactions as complimentary.`
        : `${pharmacyName} moves to ${plan.name} now. A paid transaction of ${money(amountNumber || 0, currency)} is recorded and the manager gets a receipt.`;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto border-border bg-card">
        <DialogHeader>
          <DialogTitle className="font-display text-foreground">Change plan for {pharmacyName}</DialogTitle>
          <DialogDescription>
            Currently {current ? `${current.plan.name} (${current.status.toLowerCase()})` : 'no plan'}.
            {current?.intendedPlan && ` They said they plan to move to ${current.intendedPlan.name}.`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-1">
              <Label className="text-sm text-muted-foreground">Plan</Label>
              <Select value={planId} onValueChange={(v) => { setPlanId(v); setAmount(null); }}>
                <SelectTrigger className="border-border bg-muted"><SelectValue /></SelectTrigger>
                <SelectContent>{choices.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm text-muted-foreground">Billing</Label>
              <Select value={cycle} onValueChange={(v) => { setCycle(v as BillingCycle); setAmount(null); }}>
                <SelectTrigger className="border-border bg-muted"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MONTHLY">Monthly</SelectItem>
                  <SelectItem value="YEARLY">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm text-muted-foreground">Currency</Label>
              <Select value={currency} onValueChange={(v) => { setCurrency(v as Currency); setAmount(null); }}>
                <SelectTrigger className="border-border bg-muted"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="RWF">RWF</SelectItem>
                  <SelectItem value="USD">USD</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-foreground">How should it take effect?</legend>
            <RadioGroup value={mode} onValueChange={(v) => setMode(v as typeof mode)} className="gap-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-3">
                <RadioGroupItem value="INVOICE" className="mt-0.5" />
                <span className="text-sm"><span className="font-medium text-foreground">Send an invoice</span><br /><span className="text-muted-foreground">The plan changes once you confirm their payment.</span></span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-3">
                <RadioGroupItem value="ACTIVATE_NOW" className="mt-0.5" />
                <span className="text-sm"><span className="font-medium text-foreground">Change it now</span><br /><span className="text-muted-foreground">For a payment you already received, or a free upgrade.</span></span>
              </label>
            </RadioGroup>
            {mode === 'ACTIVATE_NOW' && (
              <RadioGroup value={paymentStatus} onValueChange={(v) => setPaymentStatus(v as typeof paymentStatus)} className="ml-1 flex gap-5 pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground"><RadioGroupItem value="PAID" /> Payment received</label>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground"><RadioGroupItem value="COMPLIMENTARY" /> Complimentary</label>
              </RadioGroup>
            )}
          </fieldset>

          <div className="grid gap-3 sm:grid-cols-2">
            {!complimentary && (
              <div className="space-y-1.5">
                <Label htmlFor="amount" className="text-sm text-muted-foreground">
                  Amount ({currency}){plan.isCustom && ' - agreed with the client'}
                </Label>
                <Input id="amount" type="number" min={0} value={amountValue} onChange={(e) => setAmount(e.target.value)} className="border-border bg-muted" />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="months" className="text-sm text-muted-foreground">Months covered (optional)</Label>
              <Input id="months" type="number" min={1} max={60} value={months} onChange={(e) => setMonths(e.target.value)} placeholder={cycle === 'YEARLY' ? '12' : '1'} className="border-border bg-muted" />
            </div>
          </div>

          {plan.isCustom && (
            <fieldset className="space-y-2 rounded-md border border-border p-3">
              <legend className="px-1 text-sm font-medium text-foreground">Limits for this client</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {([['Staff accounts', 'staff', 'su'], ['Branches', 'branches', 'bu'], ['Medicines', 'medicines', 'mu']] as const).map(([label, key, flag]) => (
                  <div key={key} className="space-y-1.5">
                    <Label htmlFor={`l-${key}`} className="text-xs text-muted-foreground">{label}</Label>
                    <Input id={`l-${key}`} type="number" min={1} disabled={limits[flag]} value={limits[flag] ? '' : limits[key]} placeholder={limits[flag] ? 'Unlimited' : ''} onChange={(e) => setLimits((l) => ({ ...l, [key]: e.target.value }))} className="border-border bg-muted" />
                    <label className="flex items-center gap-2 text-xs text-muted-foreground"><Checkbox checked={limits[flag]} onCheckedChange={(c) => setLimits((l) => ({ ...l, [flag]: c === true }))} /> Unlimited</label>
                  </div>
                ))}
              </div>
            </fieldset>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="notes" className="text-sm text-muted-foreground">Internal note (optional)</Label>
            <Textarea id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="border-border bg-muted" />
          </div>

          <p className="rounded-md bg-muted p-3 text-sm text-foreground" aria-live="polite">{outcome}</p>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button disabled={!valid || saving} onClick={submit}>
              {saving ? 'Working...' : mode === 'INVOICE' ? 'Send invoice' : 'Change plan now'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function PharmacySubscriptionPage() {
  const { pharmacyId = '' } = useParams();
  const { toast } = useToast();
  const [changing, setChanging] = useState(false);
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [extendDays, setExtendDays] = useState('7');
  const [extending, setExtending] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['pharmacy-subscription', pharmacyId],
    queryFn: async () => (await api.get<Payload>(`/admin/pharmacies/${pharmacyId}/subscription`)).data,
  });

  if (isLoading) return <p className="py-12 text-center text-sm text-muted-foreground">Loading subscription...</p>;
  if (isError || !data) {
    return (
      <div className="space-y-3 py-12 text-center">
        <p className="text-sm text-destructive">Failed to load this subscription.</p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  const sub = data.subscription;

  const extendTrial = async () => {
    setExtending(true);
    try {
      await api.post(`/admin/pharmacies/${pharmacyId}/subscription/extend-trial`, { days: Number(extendDays) });
      toast({ title: `Trial extended by ${extendDays} days` });
      refetch();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Could not extend the trial', description: errorMessage(error) });
    } finally {
      setExtending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link to="/pharmacies" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Pharmacies
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-bold text-foreground">{data.pharmacy.name}</h1>
          {data.pharmacy.status === 'APPROVED' && (
            <Button className="gap-1.5" onClick={() => setChanging(true)}><Repeat className="h-4 w-4" /> Change plan</Button>
          )}
        </div>
      </div>

      {!sub ? (
        <p className="glass-card p-6 text-sm text-muted-foreground">
          {data.pharmacy.status === 'APPROVED'
            ? 'This pharmacy has no subscription yet. Change its plan to start one.'
            : 'A subscription starts when the pharmacy is approved.'}
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="glass-card space-y-3 p-5 lg:col-span-2">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-lg font-semibold text-foreground">{sub.plan.name}</h2>
              <StatusBadge status={sub.status} />
              {sub.locked && <span className="text-xs text-destructive">Accounts are disabled until they pay</span>}
            </div>
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <div className="flex justify-between"><dt className="text-muted-foreground">Started</dt><dd className="text-foreground">{fmtDate(sub.currentPeriodStart)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">{sub.status === 'EXPIRED' ? 'Ended' : 'Ends'}</dt><dd className="text-foreground">{fmtDate(sub.currentPeriodEnd)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Days left</dt><dd className="text-foreground">{sub.daysLeft}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Billing</dt><dd className="text-foreground">{sub.billingCycle ? sub.billingCycle.toLowerCase() : 'Free trial'}</dd></div>
            </dl>

            <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-3">
              <Meter label="Staff" used={sub.usage.staff} limit={sub.limits.maxStaff} />
              <Meter label="Branches" used={sub.usage.branches} limit={sub.limits.maxBranches} />
              <Meter label="Medicines" used={sub.usage.medicines} limit={sub.limits.maxMedicines} />
            </div>

            {sub.isTrial && (
              <div className="flex flex-wrap items-end gap-2 border-t border-border pt-4">
                <div className="space-y-1.5">
                  <Label htmlFor="extend" className="text-sm text-muted-foreground">Give more trial days</Label>
                  <Input id="extend" type="number" min={1} max={60} value={extendDays} onChange={(e) => setExtendDays(e.target.value)} className="w-24 border-border bg-muted" />
                </div>
                <Button variant="outline" className="gap-1.5" disabled={extending || !Number(extendDays)} onClick={extendTrial}>
                  <CalendarPlus className="h-4 w-4" /> {extending ? 'Extending...' : 'Extend trial'}
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {sub.intendedPlan && (
              <div className="glass-card p-5">
                <p className="text-xs text-muted-foreground">Plans to move to after the trial</p>
                <p className="mt-1 font-medium text-foreground">{sub.intendedPlan.name}</p>
              </div>
            )}
            {sub.networkQuote && (
              <div className="glass-card space-y-1 border-warning/40 p-5">
                <p className="text-xs font-medium text-warning">Network quote requested {fmtDate(sub.networkQuote.requestedAt)}</p>
                {(sub.networkQuote.staff || sub.networkQuote.branches) && (
                  <p className="text-sm text-foreground">
                    Needs {[sub.networkQuote.staff && `${sub.networkQuote.staff} staff`, sub.networkQuote.branches && `${sub.networkQuote.branches} branches`].filter(Boolean).join(' and ')}
                  </p>
                )}
                {sub.networkQuote.message && <p className="whitespace-pre-line text-sm text-muted-foreground">{sub.networkQuote.message}</p>}
                <p className="pt-1 text-xs text-muted-foreground">Use Change plan, pick Network, and set the price and limits you agreed.</p>
              </div>
            )}
          </div>
        </div>
      )}

      <div>
        <h2 className="mb-3 font-display text-lg font-semibold text-foreground">Invoices</h2>
        <div className="glass-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">Invoice</TableHead>
                <TableHead className="text-muted-foreground">Plan</TableHead>
                <TableHead className="text-muted-foreground">Amount</TableHead>
                <TableHead className="text-muted-foreground">Date</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.invoices.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">No invoices yet.</TableCell></TableRow>
              ) : (
                data.invoices.map((inv) => (
                  <TableRow key={inv.id} className="cursor-pointer border-border" onClick={() => setSelected(inv)}>
                    <TableCell className="font-medium text-foreground">{inv.number}</TableCell>
                    <TableCell className="text-muted-foreground">{inv.planName}</TableCell>
                    <TableCell className="text-foreground">{inv.paymentMethod === 'COMPLIMENTARY' ? 'Complimentary' : money(inv.amount, inv.currency)}</TableCell>
                    <TableCell className="text-muted-foreground">{fmtDate(inv.createdAt)}</TableCell>
                    <TableCell><StatusBadge status={inv.status} /></TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {changing && (
        <ChangePlanDialog
          pharmacyId={pharmacyId} pharmacyName={data.pharmacy.name} plans={data.plans} current={sub}
          onClose={() => setChanging(false)} onDone={refetch}
        />
      )}
      <InvoiceDialog invoice={selected} onClose={() => setSelected(null)} onChanged={refetch} />
    </div>
  );
}
