import { useState } from 'react';
import { mockOnboardingRequests, type OnboardingRequest } from '@/data/mockData';
import StatusBadge from '@/components/StatusBadge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { motion } from 'framer-motion';
import { Eye } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';

export default function OnboardingPage() {
  const [requests, setRequests] = useState(mockOnboardingRequests);
  const [selected, setSelected] = useState<OnboardingRequest | null>(null);
  const isMobile = useIsMobile();

  const handleAction = (id: string, action: 'approved' | 'rejected') => {
    setRequests((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: action, reviewedAt: new Date().toISOString() } : r
      )
    );
    setSelected(null);
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-foreground mb-6">Onboarding Requests</h1>

      {isMobile ? (
        <div className="space-y-3">
          {requests.map((req) => (
            <motion.div key={req.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-medium text-foreground text-sm">{req.pharmacyName}</p>
                <StatusBadge status={req.status} />
              </div>
              <p className="text-xs text-muted-foreground">{req.proposedManager.name} · {req.licenseNumber}</p>
              <p className="text-xs text-muted-foreground">{new Date(req.submittedAt).toLocaleDateString()}</p>
              <Button variant="ghost" size="sm" className="w-full mt-1" onClick={() => setSelected(req)}>
                <Eye className="h-3.5 w-3.5 mr-1.5" /> View Details
              </Button>
            </motion.div>
          ))}
        </div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">Pharmacy</TableHead>
                <TableHead className="text-muted-foreground">License</TableHead>
                <TableHead className="text-muted-foreground">Manager</TableHead>
                <TableHead className="text-muted-foreground">Date</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="text-muted-foreground w-20"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((req) => (
                <TableRow key={req.id} className="border-border">
                  <TableCell className="font-medium text-foreground">{req.pharmacyName}</TableCell>
                  <TableCell className="text-muted-foreground">{req.licenseNumber}</TableCell>
                  <TableCell className="text-muted-foreground">{req.proposedManager.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(req.submittedAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell><StatusBadge status={req.status} /></TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" onClick={() => setSelected(req)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </motion.div>
      )}

      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="bg-card border-border max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-foreground">{selected?.pharmacyName}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <Section label="Address" value={selected.address} />
              <Section label="Phone" value={selected.phone} />
              <Section label="Email" value={selected.email} />
              <Section label="License" value={selected.licenseNumber} />
              <div className="rounded-md bg-muted p-3 space-y-1">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Proposed Manager</p>
                <p className="text-foreground">{selected.proposedManager.name}</p>
                <p className="text-muted-foreground">{selected.proposedManager.email}</p>
                <p className="text-muted-foreground">{selected.proposedManager.phone}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Status:</span>
                <StatusBadge status={selected.status} />
              </div>
              {selected.status === 'pending' && (
                <div className="flex gap-2 pt-2">
                  <Button className="flex-1" onClick={() => handleAction(selected.id, 'approved')}>Approve</Button>
                  <Button variant="destructive" className="flex-1" onClick={() => handleAction(selected.id, 'rejected')}>Reject</Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Section({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-foreground">{value}</p>
    </div>
  );
}
