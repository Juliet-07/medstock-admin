import { useParams, useNavigate } from 'react-router-dom';
import { mockPharmacies, mockInventory } from '@/data/mockData';
import StatusBadge from '@/components/StatusBadge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';

export default function InventoryPage() {
  const { pharmacyId } = useParams<{ pharmacyId: string }>();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const pharmacy = mockPharmacies.find((p) => p.id === pharmacyId);
  const items = pharmacyId ? mockInventory[pharmacyId] || [] : [];

  if (!pharmacy) {
    return <div className="text-center text-muted-foreground py-20">Pharmacy not found.</div>;
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('/pharmacies')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-foreground">{pharmacy.name}</h1>
          <p className="text-sm text-muted-foreground">Inventory — read-only</p>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-center text-muted-foreground py-12">No inventory data.</p>
      ) : isMobile ? (
        <div className="space-y-3">
          {items.map((item) => (
            <motion.div key={item.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="font-medium text-foreground text-sm">{item.name}</p>
                <StatusBadge status={item.status} />
              </div>
              <p className="text-xs text-muted-foreground">{item.sku} · {item.category}</p>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{item.quantity} {item.unit}</span>
                <span>Exp: {item.expiryDate}</span>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">Product</TableHead>
                <TableHead className="text-muted-foreground">SKU</TableHead>
                <TableHead className="text-muted-foreground">Category</TableHead>
                <TableHead className="text-muted-foreground">Qty</TableHead>
                <TableHead className="text-muted-foreground">Expiry</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id} className="border-border">
                  <TableCell className="font-medium text-foreground">{item.name}</TableCell>
                  <TableCell className="text-muted-foreground">{item.sku}</TableCell>
                  <TableCell className="text-muted-foreground">{item.category}</TableCell>
                  <TableCell className="text-foreground">{item.quantity} {item.unit}</TableCell>
                  <TableCell className="text-muted-foreground">{item.expiryDate}</TableCell>
                  <TableCell><StatusBadge status={item.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </motion.div>
      )}
    </div>
  );
}
