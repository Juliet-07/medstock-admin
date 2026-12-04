import { useState } from "react";
import StatusBadge from "@/components/StatusBadge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { motion } from "framer-motion";
import { Eye } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useToast } from "@/hooks/use-toast";

export default function OnboardingPage() {
  const apiURL = import.meta.env.VITE_REACT_APP_BASE_URL;
  const token = localStorage.getItem("medstock_admin_token");
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const [selected, setSelected] = useState<any | null>(null);
  const [actionLoading, setActionLoading] = useState<
    "approve" | "reject" | null
  >(null);

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  // --- Fetch requests ---
  const getRequests = async () => {
    const res = await axios.get(`${apiURL}/admin/pharmacy-manager-requests`, {
      headers: authHeaders,
    });
    return res.data;
  };

  const {
    data: requests = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["onboarding-data"],
    queryFn: getRequests,
    staleTime: 5 * 60 * 1000,
  });

  // --- Approve / Reject ---
  const handleAction = async (id: string, action: "approve" | "reject") => {
    setActionLoading(action);
    try {
      await axios.post(
        `${apiURL}/admin/pharmacy-manager-requests/${id}/${action}`,
        {},
        { headers: authHeaders },
      );
      toast({
        title: action === "approve" ? "Request Approved" : "Request Rejected",
        description:
          action === "approve"
            ? "The pharmacy has been approved successfully."
            : "The request has been rejected.",
      });
      setSelected(null);
      refetch();
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Action Failed",
        description: `Failed to ${action} the request. Please try again.`,
      });
    } finally {
      setActionLoading(null);
    }
  };

  if (isLoading) {
    return (
      <p className="text-sm text-muted-foreground text-center py-12">
        Loading requests...
      </p>
    );
  }

  if (isError) {
    return (
      <div className="text-center py-12 space-y-3">
        <p className="text-sm text-destructive">
          Failed to load onboarding requests.
        </p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-foreground mb-6">
        Onboarding Requests
      </h1>

      {isMobile ? (
        <div className="space-y-3">
          {requests.map((req: any) => (
            <motion.div
              key={req.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass-card p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <p className="font-medium text-foreground text-sm">
                  {req?.pharmacy?.name}
                </p>
                <StatusBadge status={req?.pharmacy?.status} />
              </div>
              <p className="text-xs text-muted-foreground">
                {req?.manager?.firstName} {req?.manager?.lastName}
              </p>
              <p className="text-xs text-muted-foreground">
                {new Date(req.createdAt).toLocaleDateString()}
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="w-full mt-1"
                onClick={() => setSelected(req)}
              >
                <Eye className="h-3.5 w-3.5 mr-1.5" /> View Details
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
                  Contact Email
                </TableHead>
                <TableHead className="text-muted-foreground">Manager</TableHead>
                <TableHead className="text-muted-foreground">Date</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="text-muted-foreground w-20"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-muted-foreground py-12"
                  >
                    No onboarding requests found
                  </TableCell>
                </TableRow>
              ) : (
                requests.map((req: any) => (
                  <TableRow key={req.id} className="border-border">
                    <TableCell className="font-medium text-foreground">
                      {req?.pharmacy?.name}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {req?.pharmacy?.contactEmail}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {req?.manager?.firstName} {req?.manager?.lastName}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={req?.pharmacy?.status} />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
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

      {/* Detail Modal — fixed to use actual API shape */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="bg-card border-border max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-foreground">
              {selected?.pharmacy?.name}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              {/* Pharmacy details */}
              <div className="rounded-md bg-muted p-3 space-y-2">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                  Pharmacy Details
                </p>
                <Section label="Name" value={selected?.pharmacy?.name} />
                <Section
                  label="Location"
                  value={selected?.pharmacy?.location}
                />
                <Section
                  label="Contact Email"
                  value={selected?.pharmacy?.contactEmail}
                />
                <Section
                  label="Contact Phone"
                  value={selected?.pharmacy?.contactPhone}
                />
                <Section label="Status" value={selected?.pharmacy?.status} />
                <Section
                  label="Plans to move to after the trial"
                  value={selected?.intendedPlan ?? "Not chosen"}
                />
              </div>

              {/* Manager details */}
              <div className="rounded-md bg-muted p-3 space-y-2">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                  Manager Details
                </p>
                <Section
                  label="Name"
                  value={`${selected?.manager?.firstName} ${selected?.manager?.lastName}`}
                />
                <Section label="Email" value={selected?.manager?.email} />
                <Section
                  label="Phone"
                  value={selected?.manager?.phoneNumber ?? "N/A"}
                />
                <Section label="Status" value={selected?.manager?.status} />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Submitted:</span>
                <span className="text-foreground">
                  {new Date(selected?.createdAt).toLocaleDateString()}
                </span>
              </div>

              {/* Approve/Reject — only show if PENDING */}
              {selected?.pharmacy?.status === "PENDING" && (
                <div className="flex gap-2 pt-2">
                  <Button
                    className="flex-1"
                    disabled={actionLoading !== null}
                    onClick={() => handleAction(selected.id, "approve")}
                  >
                    {actionLoading === "approve" ? "Approving..." : "Approve"}
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1"
                    disabled={actionLoading !== null}
                    onClick={() => handleAction(selected.id, "reject")}
                  >
                    {actionLoading === "reject" ? "Rejecting..." : "Reject"}
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Section({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex justify-between">
      <p className="text-muted-foreground">{label}</p>
      <p className="text-foreground font-medium">{value ?? "N/A"}</p>
    </div>
  );
}
