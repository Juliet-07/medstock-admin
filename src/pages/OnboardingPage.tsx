import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { AlertTriangle, Eye, Mail, Plus } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import CredentialsNotice from "@/components/onboarding/CredentialsNotice";
import CreatePharmacyDialog from "@/components/onboarding/CreatePharmacyDialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { useToast } from "@/hooks/use-toast";
import { api, errorMessage } from "@/lib/api";
import type { Plan } from "@/lib/billing";
import {
  errorCode,
  NO_TRIAL_PLAN,
  type CredentialsResult,
  type PharmacyRequest,
} from "@/lib/onboarding";

type Status = "PENDING" | "APPROVED" | "REJECTED";

const TABS: { value: Status; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

const EMPTY_TEXT: Record<Status, string> = {
  PENDING: "No requests are waiting for review.",
  APPROVED: "No approved pharmacies yet.",
  REJECTED: "No rejected requests.",
};

export default function OnboardingPage() {
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<Status>("PENDING");
  const [selected, setSelected] = useState<PharmacyRequest | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<"approve" | "reject" | "resend" | null>(
    null,
  );
  const [creating, setCreating] = useState(false);
  const [needsTrialPlan, setNeedsTrialPlan] = useState(false);
  const [credentials, setCredentials] = useState<{
    result: CredentialsResult;
    email: string;
  } | null>(null);

  const {
    data: requests = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["onboarding-data", status],
    queryFn: async () =>
      (
        await api.get<PharmacyRequest[]>("/admin/pharmacy-manager-requests", {
          params: { status },
        })
      ).data,
  });

  // Nobody can be approved or created until a free trial plan exists, so say so up front.
  const { data: plans } = useQuery({
    queryKey: ["admin-plans"],
    queryFn: async () => (await api.get<Plan[]>("/admin/plans")).data,
  });
  const trialMissing =
    needsTrialPlan ||
    (plans !== undefined && !plans.some((p) => p.isTrial && p.isActive));

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["onboarding-data"] });
    queryClient.invalidateQueries({ queryKey: ["pharmacy-data"] });
    queryClient.invalidateQueries({ queryKey: ["users-data"] });
  };

  const closeDetails = () => {
    setSelected(null);
    setRejecting(false);
    setReason("");
  };

  /** Shows what the API says really happened, including when the email did not go out. */
  const reportResult = (
    data: CredentialsResult,
    email: string,
    title: string,
  ) => {
    if (data.emailSent) {
      toast({ title, description: data.message });
    } else {
      setCredentials({ result: data, email });
    }
  };

  const handleError = (error: unknown, fallback: string) => {
    if (errorCode(error) === NO_TRIAL_PLAN) {
      setNeedsTrialPlan(true);
      closeDetails();
      return;
    }
    toast({
      variant: "destructive",
      title: "Could not finish",
      description: errorMessage(error, fallback),
    });
  };

  const approve = async (req: PharmacyRequest) => {
    setBusy("approve");
    try {
      const { data } = await api.post<CredentialsResult>(
        `/admin/pharmacy-manager-requests/${req.id}/approve`,
        {},
      );
      setNeedsTrialPlan(false);
      closeDetails();
      reportResult(data, req.manager.email, "Pharmacy approved");
      refresh();
    } catch (error) {
      handleError(error, "The request was not approved. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const reject = async (req: PharmacyRequest) => {
    setBusy("reject");
    try {
      const { data } = await api.post<{ message: string }>(
        `/admin/pharmacy-manager-requests/${req.id}/reject`,
        { reason: reason.trim() },
      );
      closeDetails();
      toast({ title: "Request rejected", description: data.message });
      refresh();
    } catch (error) {
      handleError(error, "The request was not rejected. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const resend = async (req: PharmacyRequest) => {
    const ok = window.confirm(
      `Send ${req.manager.email} new login details? This sets a new temporary password and the old one stops working.`,
    );
    if (!ok) return;
    setBusy("resend");
    try {
      const { data } = await api.post<CredentialsResult>(
        `/admin/pharmacies/${req.id}/resend-credentials`,
      );
      closeDetails();
      reportResult(data, req.manager.email, "Login details sent");
    } catch (error) {
      handleError(error, "The login details were not sent. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const planText = (req: PharmacyRequest) => req.intendedPlan ?? "Not chosen";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Onboarding Requests
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review pharmacies that asked for access, or add one yourself.
          </p>
        </div>
        <Button className="gap-1.5" onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" /> Create pharmacy
        </Button>
      </div>

      {trialMissing && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-lg border border-warning/30 bg-warning/10 p-4 text-sm"
        >
          <AlertTriangle
            className="h-5 w-5 shrink-0 text-warning"
            aria-hidden
          />
          <p className="min-w-0 flex-1 text-foreground">
            There is no free trial plan yet. Pharmacies can not be approved or
            created until you add one.
          </p>
          <Button asChild size="sm" variant="outline">
            <Link to="/plans">Go to Plans</Link>
          </Button>
        </div>
      )}

      <Tabs value={status} onValueChange={(v) => setStatus(v as Status)}>
        <TabsList>
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          Loading requests...
        </p>
      ) : isError ? (
        <div className="space-y-3 py-12 text-center">
          <p className="text-sm text-destructive">
            Failed to load onboarding requests.
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : isMobile ? (
        <div className="space-y-3">
          {requests.length === 0 && (
            <p className="py-12 text-center text-sm text-muted-foreground">
              {EMPTY_TEXT[status]}
            </p>
          )}
          {requests.map((req) => (
            <motion.div
              key={req.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass-card space-y-2 p-4"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-foreground">
                  {req.pharmacy.name}
                </p>
                <StatusBadge status={req.pharmacy.status} />
              </div>
              <p className="text-xs text-muted-foreground">
                {req.manager.firstName} {req.manager.lastName}
              </p>
              <p className="text-xs text-muted-foreground">
                Plan after trial: {planText(req)}
              </p>
              <p className="text-xs text-muted-foreground">
                {new Date(req.createdAt).toLocaleDateString()}
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-1 w-full"
                onClick={() => setSelected(req)}
              >
                <Eye className="mr-1.5 h-3.5 w-3.5" /> View details
              </Button>
            </motion.div>
          ))}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-card overflow-hidden"
        >
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">
                  Pharmacy
                </TableHead>
                <TableHead className="text-muted-foreground">
                  Contact email
                </TableHead>
                <TableHead className="text-muted-foreground">Manager</TableHead>
                <TableHead className="text-muted-foreground">
                  Plan after trial
                </TableHead>
                <TableHead className="text-muted-foreground">Date</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-12 text-center text-muted-foreground"
                  >
                    {EMPTY_TEXT[status]}
                  </TableCell>
                </TableRow>
              ) : (
                requests.map((req) => (
                  <TableRow key={req.id} className="border-border">
                    <TableCell className="font-medium text-foreground">
                      {req.pharmacy.name}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {req.pharmacy.contactEmail}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {req.manager.firstName} {req.manager.lastName}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {planText(req)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={req.pharmacy.status} />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`View ${req.pharmacy.name}`}
                        onClick={() => setSelected(req)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </motion.div>
      )}

      <Dialog
        open={!!selected}
        onOpenChange={(open) => !open && closeDetails()}
      >
        <DialogContent className="max-w-lg border-border bg-card">
          <DialogHeader>
            <DialogTitle className="font-display text-foreground">
              {selected?.pharmacy.name}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="space-y-2 rounded-md bg-muted p-3">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Pharmacy details
                </p>
                <Row label="Location" value={selected.pharmacy.location} />
                <Row
                  label="Contact email"
                  value={selected.pharmacy.contactEmail}
                />
                <Row
                  label="Contact phone"
                  value={selected.pharmacy.contactPhone}
                />
                <Row label="Status" value={selected.pharmacy.status} />
                <Row label="Plan after the trial" value={planText(selected)} />
                {selected.pharmacy.rejectionReason && (
                  <Row
                    label="Reason for rejection"
                    value={selected.pharmacy.rejectionReason}
                  />
                )}
              </div>

              <div className="space-y-2 rounded-md bg-muted p-3">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Manager details
                </p>
                <Row
                  label="Name"
                  value={`${selected.manager.firstName} ${selected.manager.lastName}`}
                />
                <Row label="Email" value={selected.manager.email} />
                <Row
                  label="Phone"
                  value={selected.manager.phoneNumber ?? "N/A"}
                />
                <Row label="Status" value={selected.manager.status} />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Submitted:</span>
                <span className="text-foreground">
                  {new Date(selected.createdAt).toLocaleDateString()}
                </span>
              </div>

              {selected.pharmacy.status === "PENDING" && !rejecting && (
                <div className="flex gap-2 pt-2">
                  <Button
                    className="flex-1"
                    disabled={busy !== null}
                    onClick={() => approve(selected)}
                  >
                    {busy === "approve" ? "Approving..." : "Approve"}
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1"
                    disabled={busy !== null}
                    onClick={() => setRejecting(true)}
                  >
                    Reject
                  </Button>
                </div>
              )}

              {selected.pharmacy.status === "PENDING" && rejecting && (
                <div className="space-y-2 pt-2">
                  <Label htmlFor="reject-reason">
                    Why is it being rejected? The applicant will read this.
                  </Label>
                  <Textarea
                    id="reject-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="For example: we could not verify the licence number."
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      disabled={busy !== null}
                      onClick={() => setRejecting(false)}
                    >
                      Back
                    </Button>
                    <Button
                      variant="destructive"
                      className="flex-1"
                      disabled={busy !== null || reason.trim().length === 0}
                      onClick={() => reject(selected)}
                    >
                      {busy === "reject" ? "Rejecting..." : "Reject request"}
                    </Button>
                  </div>
                </div>
              )}

              {selected.pharmacy.status === "APPROVED" && (
                <div className="space-y-2 pt-2">
                  <Button
                    variant="outline"
                    className="w-full gap-1.5"
                    disabled={busy !== null}
                    onClick={() => resend(selected)}
                  >
                    <Mail className="h-4 w-4" />
                    {busy === "resend" ? "Sending..." : "Resend login details"}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Use this when the manager did not get the first email. It
                    sets a new temporary password.
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <CreatePharmacyDialog
        open={creating}
        onClose={() => setCreating(false)}
        onNoTrialPlan={() => setNeedsTrialPlan(true)}
        onCreated={(result, email) => {
          setNeedsTrialPlan(false);
          reportResult(result, email, "Pharmacy created");
          setStatus("APPROVED");
          refresh();
        }}
      />

      <CredentialsNotice
        result={credentials?.result ?? null}
        email={credentials?.email}
        onClose={() => setCredentials(null)}
      />
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex justify-between gap-4">
      <p className="text-muted-foreground">{label}</p>
      <p className="text-right font-medium text-foreground">{value ?? "N/A"}</p>
    </div>
  );
}
