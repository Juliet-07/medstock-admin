export type Currency = 'USD' | 'RWF';
export type BillingCycle = 'MONTHLY' | 'YEARLY';

export interface Limits {
  maxStaff: number | null;
  maxBranches: number | null;
  maxMedicines: number | null;
}

export interface Plan {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  isTrial: boolean;
  isCustom: boolean;
  trialDays: number | null;
  pricing: {
    usd: { monthly: number; yearly: number };
    rwf: { monthly: number; yearly: number };
  };
  limits: Limits;
  features: string[];
  highlighted: boolean;
  isActive: boolean;
  sortOrder: number;
  subscriberCount?: number;
}

export interface Invoice {
  id: string;
  number: string;
  pharmacy: { id: string; name?: string; location?: string; contactEmail?: string };
  planName: string;
  billingCycle: BillingCycle;
  currency: Currency;
  amount: number;
  status: 'PENDING' | 'PAID' | 'REJECTED' | 'CANCELLED';
  paymentMethod: 'MANUAL' | 'COMPLIMENTARY' | null;
  requestedByRole: 'CLIENT' | 'ADMIN';
  paymentReference: string | null;
  paymentReferenceAt: string | null;
  paymentNote: string | null;
  notes: string | null;
  rejectionReason: string | null;
  issuedAt: string;
  paidAt: string | null;
  createdAt: string;
}

export const money = (amount: number, currency: Currency) =>
  currency === 'USD' ? `$${amount.toLocaleString('en-US')}` : `RWF ${amount.toLocaleString('en-US')}`;

export const fmtDate = (value?: string | Date | null) =>
  value
    ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : '-';

export const limitText = (value: number | null) => (value === null ? 'Unlimited' : String(value));

export const priceFor = (plan: Plan, currency: Currency, cycle: BillingCycle) =>
  plan.pricing?.[currency === 'USD' ? 'usd' : 'rwf']?.[cycle === 'YEARLY' ? 'yearly' : 'monthly'] ?? 0;
