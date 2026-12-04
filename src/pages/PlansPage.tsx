import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  Lock,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { api, errorMessage } from "@/lib/api";
import { limitText, money, type Plan } from "@/lib/billing";
import { cn } from "@/lib/utils";

type Kind = "PAID" | "TRIAL" | "CUSTOM";

interface FormState {
  name: string;
  tagline: string;
  kind: Kind;
  trialDays: string;
  usdMonthly: string;
  usdYearly: string;
  rwfMonthly: string;
  rwfYearly: string;
  staff: string;
  branches: string;
  medicines: string;
  staffUnlimited: boolean;
  branchesUnlimited: boolean;
  medicinesUnlimited: boolean;
  features: string;
  highlighted: boolean;
  isActive: boolean;
  sortOrder: string;
}

const AI_FEATURE = "AI-enhanced forecasting";

const emptyForm: FormState = {
  name: "",
  tagline: "",
  kind: "PAID",
  trialDays: "14",
  usdMonthly: "",
  usdYearly: "",
  rwfMonthly: "",
  rwfYearly: "",
  staff: "3",
  branches: "1",
  medicines: "300",
  staffUnlimited: false,
  branchesUnlimited: false,
  medicinesUnlimited: true,
  features: "",
  highlighted: false,
  isActive: true,
  sortOrder: "0",
};

/**
 * Starting points for the "New plan" form. They only fill in the form: nothing is saved until
 * the super admin presses Create plan, and prices are left blank on purpose.
 */
const PRESETS: { label: string; hint: string; values: Partial<FormState> }[] = [
  {
    label: "Free trial",
    hint: "14 days, 5 staff, 2 branches",
    values: {
      name: "Free trial",
      kind: "TRIAL",
      trialDays: "14",
      tagline: "Try everything free before you choose a plan.",
      staff: "5",
      branches: "2",
      medicinesUnlimited: true,
      staffUnlimited: false,
      branchesUnlimited: false,
    },
  },
  {
    label: "Starter",
    hint: "One pharmacy getting started",
    values: {
      name: "Starter",
      kind: "PAID",
      tagline: "For a single pharmacy getting started.",
      staff: "3",
      branches: "1",
      medicinesUnlimited: true,
      staffUnlimited: false,
      branchesUnlimited: false,
    },
  },
  {
    label: "Professional",
    hint: "10 staff, 2 branches",
    values: {
      name: "Professional",
      kind: "PAID",
      tagline: "For a busy pharmacy with a growing team.",
      highlighted: true,
      staff: "10",
      branches: "2",
      medicinesUnlimited: true,
      staffUnlimited: false,
      branchesUnlimited: false,
    },
  },
  {
    label: "Network",
    hint: "Priced per client",
    values: {
      name: "Network",
      kind: "CUSTOM",
      tagline: "For pharmacy groups. Priced to fit your network.",
      staffUnlimited: true,
      branchesUnlimited: true,
      medicinesUnlimited: true,
    },
  },
];

const toForm = (p: Plan): FormState => ({
  name: p.name,
  tagline: p.tagline ?? "",
  kind: p.isTrial ? "TRIAL" : p.isCustom ? "CUSTOM" : "PAID",
  trialDays: String(p.trialDays ?? 14),
  usdMonthly: String(p.pricing?.usd?.monthly ?? 0),
  usdYearly: String(p.pricing?.usd?.yearly ?? 0),
  rwfMonthly: String(p.pricing?.rwf?.monthly ?? 0),
  rwfYearly: String(p.pricing?.rwf?.yearly ?? 0),
  staff: String(p.limits.maxStaff ?? ""),
  branches: String(p.limits.maxBranches ?? ""),
  medicines: String(p.limits.maxMedicines ?? ""),
  staffUnlimited: p.limits.maxStaff === null,
  branchesUnlimited: p.limits.maxBranches === null,
  medicinesUnlimited: p.limits.maxMedicines === null,
  // The API always puts AI forecasting first. It is shown as a locked line, so it is left out of the editable list.
  features: p.features.filter((f) => f !== AI_FEATURE).join("\n"),
  highlighted: p.highlighted,
  isActive: p.isActive,
  sortOrder: String(p.sortOrder ?? 0),
});

const num = (v: string) => (v.trim() === "" ? 0 : Number(v));

function LimitField({
  id,
  label,
  value,
  unlimited,
  onValue,
  onUnlimited,
}: {
  id: string;
  label: string;
  value: string;
  unlimited: boolean;
  onValue: (v: string) => void;
  onUnlimited: (v: boolean) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        min={1}
        value={unlimited ? "" : value}
        disabled={unlimited}
        placeholder={unlimited ? "Unlimited" : ""}
        onChange={(e) => onValue(e.target.value)}
        className="border-border bg-muted"
      />
      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        <Checkbox
          checked={unlimited}
          onCheckedChange={(c) => onUnlimited(c === true)}
        />{" "}
        Unlimited
      </label>
    </div>
  );
}

function PlanForm({
  plan,
  preset,
  onClose,
  onSaved,
}: {
  plan: Plan | null;
  preset?: Partial<FormState>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(
    plan ? toForm(plan) : { ...emptyForm, ...preset },
  );
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const priced = form.kind === "PAID";
  const valid =
    form.name.trim().length > 0 &&
    (form.staffUnlimited || Number(form.staff) >= 1) &&
    (form.branchesUnlimited || Number(form.branches) >= 1) &&
    (form.medicinesUnlimited || Number(form.medicines) >= 1) &&
    (form.kind !== "TRIAL" || Number(form.trialDays) >= 1);

  const submit = async () => {
    setSaving(true);
    const body = {
      name: form.name.trim(),
      tagline: form.tagline.trim(),
      isTrial: form.kind === "TRIAL",
      isCustom: form.kind === "CUSTOM",
      ...(form.kind === "TRIAL" ? { trialDays: Number(form.trialDays) } : {}),
      pricing: priced
        ? {
            usd: { monthly: num(form.usdMonthly), yearly: num(form.usdYearly) },
            rwf: { monthly: num(form.rwfMonthly), yearly: num(form.rwfYearly) },
          }
        : { usd: { monthly: 0, yearly: 0 }, rwf: { monthly: 0, yearly: 0 } },
      limits: {
        maxStaff: form.staffUnlimited ? null : Number(form.staff),
        maxBranches: form.branchesUnlimited ? null : Number(form.branches),
        maxMedicines: form.medicinesUnlimited ? null : Number(form.medicines),
      },
      features: form.features
        .split("\n")
        .map((f) => f.trim())
        .filter(Boolean),
      highlighted: form.highlighted,
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder) || 0,
    };
    try {
      if (plan) await api.patch(`/admin/plans/${plan.id}`, body);
      else await api.post("/admin/plans", body);
      toast({ title: plan ? "Plan updated" : "Plan created" });
      onSaved();
      onClose();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Could not save the plan",
        description: errorMessage(error),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-border bg-card">
        <DialogHeader>
          <DialogTitle className="font-display text-foreground">
            {plan ? `Edit ${plan.name}` : "New plan"}
          </DialogTitle>
          <DialogDescription>
            {plan && (plan.subscriberCount ?? 0) > 0
              ? `${plan.subscriberCount} client${plan.subscriberCount === 1 ? " is" : "s are"} on this plan. Limit changes apply to them straight away. Price changes only affect new invoices.`
              : "Clients see this plan on the website and when they register."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-sm text-muted-foreground">
                Name
              </Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                className="border-border bg-muted"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm text-muted-foreground">Type</Label>
              <Select
                value={form.kind}
                onValueChange={(v) => set("kind", v as Kind)}
              >
                <SelectTrigger className="border-border bg-muted">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PAID">Paid, with set prices</SelectItem>
                  <SelectItem value="TRIAL">Free trial</SelectItem>
                  <SelectItem value="CUSTOM">
                    Custom, priced per client (quote)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tagline" className="text-sm text-muted-foreground">
              One-line description
            </Label>
            <Input
              id="tagline"
              value={form.tagline}
              onChange={(e) => set("tagline", e.target.value)}
              className="border-border bg-muted"
            />
          </div>

          {form.kind === "TRIAL" && (
            <div className="max-w-[10rem] space-y-1.5">
              <Label
                htmlFor="trialDays"
                className="text-sm text-muted-foreground"
              >
                Trial length (days)
              </Label>
              <Input
                id="trialDays"
                type="number"
                min={1}
                max={90}
                value={form.trialDays}
                onChange={(e) => set("trialDays", e.target.value)}
                className="border-border bg-muted"
              />
            </div>
          )}

          {priced && (
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-foreground">
                Prices
              </legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(
                  [
                    ["usdMonthly", "USD per month"],
                    ["usdYearly", "USD per year"],
                    ["rwfMonthly", "RWF per month"],
                    ["rwfYearly", "RWF per year"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className="space-y-1.5">
                    <Label
                      htmlFor={key}
                      className="text-xs text-muted-foreground"
                    >
                      {label}
                    </Label>
                    <Input
                      id={key}
                      type="number"
                      min={0}
                      value={form[key]}
                      onChange={(e) => set(key, e.target.value)}
                      className="border-border bg-muted"
                    />
                  </div>
                ))}
              </div>
            </fieldset>
          )}
          {form.kind === "CUSTOM" && (
            <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
              Clients can not buy this plan themselves. They send a quote
              request, then you set the price and limits for them from their
              pharmacy page. The limits below are the starting point.
            </p>
          )}

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-foreground">
              What the plan allows
            </legend>
            <div className="grid gap-4 sm:grid-cols-3">
              <LimitField
                id="staff"
                label="Staff accounts"
                value={form.staff}
                unlimited={form.staffUnlimited}
                onValue={(v) => set("staff", v)}
                onUnlimited={(v) => set("staffUnlimited", v)}
              />
              <LimitField
                id="branches"
                label="Branches"
                value={form.branches}
                unlimited={form.branchesUnlimited}
                onValue={(v) => set("branches", v)}
                onUnlimited={(v) => set("branchesUnlimited", v)}
              />
              <LimitField
                id="medicines"
                label="Medicines"
                value={form.medicines}
                unlimited={form.medicinesUnlimited}
                onValue={(v) => set("medicines", v)}
                onUnlimited={(v) => set("medicinesUnlimited", v)}
              />
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor="features" className="text-sm text-muted-foreground">
              Features shown on the pricing card (one per line)
            </Label>
            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/50 px-3 py-2 text-sm text-foreground">
              <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
              {AI_FEATURE}
              <span className="ml-auto text-xs text-muted-foreground">
                Included in every plan
              </span>
            </div>
            <Textarea
              id="features"
              rows={5}
              value={form.features}
              onChange={(e) => set("features", e.target.value)}
              className="border-border bg-muted"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="flex items-center justify-between gap-3 rounded-md border border-border p-3 text-sm text-foreground">
              Visible to clients
              <Switch
                checked={form.isActive}
                onCheckedChange={(v) => set("isActive", v)}
              />
            </label>
            <label className="flex items-center justify-between gap-3 rounded-md border border-border p-3 text-sm text-foreground">
              Most popular
              <Switch
                checked={form.highlighted}
                onCheckedChange={(v) => set("highlighted", v)}
              />
            </label>
            <div className="space-y-1.5">
              <Label htmlFor="sort" className="text-xs text-muted-foreground">
                Order (smallest first)
              </Label>
              <Input
                id="sort"
                type="number"
                value={form.sortOrder}
                onChange={(e) => set("sortOrder", e.target.value)}
                className="border-border bg-muted"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button disabled={!valid || saving} onClick={submit}>
              {saving ? "Saving..." : plan ? "Save changes" : "Create plan"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function PlansPage() {
  const { toast } = useToast();
  const [editing, setEditing] = useState<Plan | "new" | null>(null);
  const [preset, setPreset] = useState<Partial<FormState> | undefined>(
    undefined,
  );
  const startNew = (values?: Partial<FormState>) => {
    setPreset(values);
    setEditing("new");
  };

  const {
    data: plans = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["admin-plans"],
    queryFn: async () => (await api.get<Plan[]>("/admin/plans")).data,
  });

  const toggleVisible = async (plan: Plan) => {
    try {
      await api.patch(`/admin/plans/${plan.id}`, { isActive: !plan.isActive });
      toast({
        title: plan.isActive
          ? `${plan.name} is now hidden from clients`
          : `${plan.name} is now visible to clients`,
      });
      refetch();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Could not change the plan",
        description: errorMessage(error),
      });
    }
  };

  const remove = async (plan: Plan) => {
    if (
      !window.confirm(`Delete the ${plan.name} plan? This can not be undone.`)
    )
      return;
    try {
      await api.delete(`/admin/plans/${plan.id}`);
      toast({ title: `${plan.name} deleted` });
      refetch();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Could not delete the plan",
        description: errorMessage(error),
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Plans
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            What clients see on the website and when they register. AI-enhanced
            forecasting is in every plan.
          </p>
        </div>
        <Button className="gap-1.5" onClick={() => startNew()}>
          <Plus className="h-4 w-4" /> New plan
        </Button>
      </div>

      {!isLoading &&
        !isError &&
        plans.length > 0 &&
        !plans.some((p) => p.isTrial && p.isActive) && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/10 p-4 text-sm text-foreground"
          >
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-warning"
              aria-hidden
            />
            <p>
              There is no active free trial plan. Pharmacies can not be approved
              or created until one is active.
            </p>
          </div>
        )}

      {isLoading ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          Loading plans...
        </p>
      ) : isError ? (
        <div className="space-y-3 py-12 text-center">
          <p className="text-sm text-destructive">Failed to load plans.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : plans.length === 0 ? (
        <div className="glass-card mx-auto max-w-2xl space-y-4 p-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-foreground">
              No plans yet
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Nothing is set up for you. Start with a free trial plan, because
              pharmacies can not be approved without one. Then add the plans
              clients can move to.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => startNew(p.values)}
                className="rounded-lg border border-border p-3 text-left transition-colors hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span className="block text-sm font-medium text-foreground">
                  {p.label}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {p.hint}
                </span>
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            These only fill in the form. You can change anything, and nothing is
            saved until you press Create plan.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={cn(
                "glass-card flex flex-col p-5",
                !plan.isActive && "opacity-70",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-foreground">
                  {plan.name}
                </h2>
                <div className="flex flex-wrap justify-end gap-1">
                  {plan.isTrial && (
                    <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-medium text-warning">
                      Trial
                    </span>
                  )}
                  {plan.isCustom && (
                    <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground">
                      Quote
                    </span>
                  )}
                  {plan.highlighted && (
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">
                      Popular
                    </span>
                  )}
                  {!plan.isActive && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      Hidden
                    </span>
                  )}
                </div>
              </div>
              <p className="mt-1 min-h-[2.5rem] text-xs text-muted-foreground">
                {plan.tagline}
              </p>

              <p className="mt-3 text-xl font-bold text-foreground">
                {plan.isTrial
                  ? `${plan.trialDays} days free`
                  : plan.isCustom
                    ? "Custom"
                    : `${money(plan.pricing.usd.monthly, "USD")} / month`}
              </p>
              {!plan.isTrial && !plan.isCustom && (
                <p className="text-xs text-muted-foreground">
                  {money(plan.pricing.usd.yearly, "USD")} per year ·{" "}
                  {money(plan.pricing.rwf.monthly, "RWF")} per month
                </p>
              )}

              <dl className="mt-4 space-y-1.5 text-sm">
                {(
                  [
                    ["Staff", plan.limits.maxStaff],
                    ["Branches", plan.limits.maxBranches],
                    ["Medicines", plan.limits.maxMedicines],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="flex justify-between">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-medium text-foreground">
                      {limitText(value)}
                    </dd>
                  </div>
                ))}
              </dl>

              <ul className="mt-4 flex-1 space-y-1.5 text-xs text-muted-foreground">
                {plan.features.slice(0, 5).map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check
                      className="mt-0.5 h-3 w-3 shrink-0 text-success"
                      aria-hidden
                    />
                    {f}
                  </li>
                ))}
                {plan.features.length > 5 && (
                  <li className="pl-5">+ {plan.features.length - 5} more</li>
                )}
              </ul>

              <p className="mt-4 text-xs text-muted-foreground">
                {plan.subscriberCount ?? 0} client
                {plan.subscriberCount === 1 ? "" : "s"} on this plan
              </p>

              <div className="mt-3 flex gap-1.5 border-t border-border pt-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 gap-1.5"
                  onClick={() => setEditing(plan)}
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={
                    plan.isActive ? `Hide ${plan.name}` : `Show ${plan.name}`
                  }
                  title={
                    plan.isActive ? "Hide from clients" : "Show to clients"
                  }
                  onClick={() => toggleVisible(plan)}
                >
                  {plan.isActive ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${plan.name}`}
                  onClick={() => remove(plan)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {editing && (
        <PlanForm
          plan={editing === "new" ? null : editing}
          preset={editing === "new" ? preset : undefined}
          onClose={() => setEditing(null)}
          onSaved={refetch}
        />
      )}
    </div>
  );
}
