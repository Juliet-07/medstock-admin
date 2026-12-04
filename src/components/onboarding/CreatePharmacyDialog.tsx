import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { api, errorMessage } from "@/lib/api";
import type { Plan } from "@/lib/billing";
import { errorCode, NO_TRIAL_PLAN, type CredentialsResult } from "@/lib/onboarding";

interface FormState {
  pharmacyName: string;
  location: string;
  contactEmail: string;
  contactPhone: string;
  city: string;
  country: string;
  licenseNumber: string;
  managerFirstName: string;
  managerLastName: string;
  managerEmail: string;
  managerPhone: string;
  intendedPlanId: string;
}

const empty: FormState = {
  pharmacyName: "",
  location: "",
  contactEmail: "",
  contactPhone: "",
  city: "",
  country: "",
  licenseNumber: "",
  managerFirstName: "",
  managerLastName: "",
  managerEmail: "",
  managerPhone: "",
  intendedPlanId: "none",
};

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

function Field({
  id,
  label,
  value,
  onChange,
  type = "text",
  required,
  placeholder,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  error?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      <Input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        aria-invalid={!!error}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

/** Lets the super admin create a pharmacy and its manager without waiting for a request. */
export default function CreatePharmacyDialog({
  open,
  onClose,
  onCreated,
  onNoTrialPlan,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (result: CredentialsResult, managerEmail: string) => void;
  onNoTrialPlan: () => void;
}) {
  const [form, setForm] = useState<FormState>(empty);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const set = (key: keyof FormState) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const { data: plans = [] } = useQuery({
    queryKey: ["admin-plans"],
    queryFn: async () => (await api.get<Plan[]>("/admin/plans")).data,
    enabled: open,
  });
  const choosable = plans.filter((p) => p.isActive && !p.isTrial);

  const errors: Partial<Record<keyof FormState, string>> = {};
  if (!form.pharmacyName.trim()) errors.pharmacyName = "Enter the pharmacy name.";
  if (!form.location.trim()) errors.location = "Enter where the pharmacy is.";
  if (!isEmail(form.contactEmail)) errors.contactEmail = "Enter a valid email.";
  if (!form.contactPhone.trim()) errors.contactPhone = "Enter a phone number.";
  if (!form.managerFirstName.trim()) errors.managerFirstName = "Enter a first name.";
  if (!form.managerLastName.trim()) errors.managerLastName = "Enter a last name.";
  if (!isEmail(form.managerEmail)) errors.managerEmail = "Enter a valid email.";
  const shown = (key: keyof FormState) => (touched ? errors[key] : undefined);

  const close = () => {
    setForm(empty);
    setTouched(false);
    setServerError(null);
    onClose();
  };

  const submit = async () => {
    setTouched(true);
    if (Object.keys(errors).length) return;
    setSaving(true);
    setServerError(null);

    const optional = (v: string) => (v.trim() ? v.trim() : undefined);
    try {
      const { data } = await api.post<CredentialsResult>("/admin/pharmacies", {
        pharmacyName: form.pharmacyName.trim(),
        location: form.location.trim(),
        contactEmail: form.contactEmail.trim(),
        contactPhone: form.contactPhone.trim(),
        city: optional(form.city),
        country: optional(form.country),
        licenseNumber: optional(form.licenseNumber),
        managerFirstName: form.managerFirstName.trim(),
        managerLastName: form.managerLastName.trim(),
        managerEmail: form.managerEmail.trim(),
        managerPhone: optional(form.managerPhone),
        intendedPlanId:
          form.intendedPlanId === "none" ? undefined : form.intendedPlanId,
      });
      const email = form.managerEmail.trim();
      close();
      onCreated(data, email);
    } catch (error) {
      if (errorCode(error) === NO_TRIAL_PLAN) {
        close();
        onNoTrialPlan();
      } else {
        setServerError(errorMessage(error, "The pharmacy was not created. Try again."));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !saving && close()}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto border-border bg-card">
        <DialogHeader>
          <DialogTitle className="font-display text-foreground">Create a pharmacy</DialogTitle>
          <DialogDescription>
            Adds an approved pharmacy and its manager. The free trial starts straight away and the
            manager gets an email with a temporary password.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <fieldset className="space-y-3">
            <legend className="mb-1 text-sm font-medium text-foreground">Pharmacy</legend>
            <Field id="pharmacyName" label="Name" required value={form.pharmacyName} onChange={set("pharmacyName")} error={shown("pharmacyName")} />
            <Field id="location" label="Location" required value={form.location} onChange={set("location")} placeholder="Street, area" error={shown("location")} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="contactEmail" label="Contact email" type="email" required value={form.contactEmail} onChange={set("contactEmail")} error={shown("contactEmail")} />
              <Field id="contactPhone" label="Contact phone" required value={form.contactPhone} onChange={set("contactPhone")} error={shown("contactPhone")} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field id="city" label="City" value={form.city} onChange={set("city")} />
              <Field id="country" label="Country" value={form.country} onChange={set("country")} />
              <Field id="licenseNumber" label="Licence number" value={form.licenseNumber} onChange={set("licenseNumber")} />
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="mb-1 text-sm font-medium text-foreground">Manager</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="managerFirstName" label="First name" required value={form.managerFirstName} onChange={set("managerFirstName")} error={shown("managerFirstName")} />
              <Field id="managerLastName" label="Last name" required value={form.managerLastName} onChange={set("managerLastName")} error={shown("managerLastName")} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="managerEmail" label="Email (they sign in with this)" type="email" required value={form.managerEmail} onChange={set("managerEmail")} error={shown("managerEmail")} />
              <Field id="managerPhone" label="Phone" value={form.managerPhone} onChange={set("managerPhone")} />
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor="intendedPlan">Plan they expect to move to after the trial</Label>
            <Select value={form.intendedPlanId} onValueChange={set("intendedPlanId")}>
              <SelectTrigger id="intendedPlan"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Not decided</SelectItem>
                {choosable.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {serverError && (
            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {serverError}
            </p>
          )}

          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={close} disabled={saving}>Cancel</Button>
            <Button className="flex-1" onClick={submit} disabled={saving}>
              {saving ? "Creating..." : "Create pharmacy"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
