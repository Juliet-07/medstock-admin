import { useNavigate } from 'react-router-dom';
import { mockPharmacies } from '@/data/mockData';
import StatusBadge from '@/components/StatusBadge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { Package } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';

export default function PharmaciesPage() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-foreground mb-6">Pharmacies</h1>

      {isMobile ? (
        <div className="space-y-3">
          {mockPharmacies.map((ph) => (
            <motion.div key={ph.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-medium text-foreground text-sm">{ph.name}</p>
                <StatusBadge status={ph.status} />
              </div>
              <p className="text-xs text-muted-foreground">{ph.address}</p>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>{ph.managersCount} managers</span>
                <span>{ph.staffCount} staff</span>
              </div>
              <Button variant="ghost" size="sm" className="w-full mt-1 gap-1.5" onClick={() => navigate(`/pharmacies/${ph.id}/inventory`)}>
                <Package className="h-3.5 w-3.5" /> View Inventory
              </Button>
            </motion.div>
          ))}
        </div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">Name</TableHead>
                <TableHead className="text-muted-foreground">License</TableHead>
                <TableHead className="text-muted-foreground">Managers</TableHead>
                <TableHead className="text-muted-foreground">Staff</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="text-muted-foreground w-24">Inventory</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockPharmacies.map((ph) => (
                <TableRow key={ph.id} className="border-border">
                  <TableCell>
                    <div>
                      <p className="font-medium text-foreground">{ph.name}</p>
                      <p className="text-xs text-muted-foreground">{ph.address}</p>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{ph.licenseNumber}</TableCell>
                  <TableCell className="text-foreground">{ph.managersCount}</TableCell>
                  <TableCell className="text-foreground">{ph.staffCount}</TableCell>
                  <TableCell><StatusBadge status={ph.status} /></TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground hover:text-foreground" onClick={() => navigate(`/pharmacies/${ph.id}/inventory`)}>
                      <Package className="h-3.5 w-3.5" /> View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </motion.div>
      )}
    </div>
  );
}
