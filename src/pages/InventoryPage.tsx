import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import StatusBadge from '@/components/StatusBadge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';
import { formatDate } from '@/lib/utils';

export default function InventoryPage() {
  const { pharmacyId } = useParams<{ pharmacyId: string }>();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const apiURL = import.meta.env.VITE_REACT_APP_BASE_URL;
  const token = localStorage.getItem("medstock_admin_token");

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  // --- Fetch inventory for this pharmacy ---
  const getInventory = async () => {
    const res = await axios.get(`${apiURL}/admin/pharmacies/${pharmacyId}/inventory`, {
      headers: authHeaders,
    });
    console.log(res)
    return res.data;
  };

  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["pharmacy-inventory", pharmacyId],
    queryFn: getInventory,
    enabled: !!pharmacyId, // don't fetch if no id
    staleTime: 5 * 60 * 1000,
  });

  // API likely returns { pharmacy: {...}, medicines: [...] }
  // adjust these if your response shape differs
  const pharmacy = data?.pharmacy ?? null;
  const items = data?.medicines ?? data ?? [];

  if (isLoading) {
    return <p className="text-sm text-muted-foreground text-center py-12">Loading inventory...</p>;
  }

  if (isError) {
    return (
      <div className="text-center py-12 space-y-3">
        <p className="text-sm text-destructive">Failed to load inventory.</p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('/pharmacies')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-foreground">
            {pharmacy?.name ?? "Pharmacy"}
          </h1>
          <p className="text-sm text-muted-foreground">Inventory — read-only</p>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-center text-muted-foreground py-12">No inventory data.</p>
      ) : isMobile ? (
        <div className="space-y-3">
          {items.map((item: any) => (
            <motion.div key={item.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="font-medium text-foreground text-sm">{item.name}</p>
                <StatusBadge status={item.status} />
              </div>
              <p className="text-xs text-muted-foreground">
                {item.batchNumber} · {item.category}
              </p>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{item.currentStock} {item.unit}</span>
                <span>Exp: {item.expiryDate ? formatDate(item.expiryDate) : "N/A"}</span>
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
                <TableHead className="text-muted-foreground">Batch No.</TableHead>
                <TableHead className="text-muted-foreground">Category</TableHead>
                <TableHead className="text-muted-foreground">Stock</TableHead>
                <TableHead className="text-muted-foreground">Unit Price</TableHead>
                <TableHead className="text-muted-foreground">Expiry</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item: any) => (
                <TableRow key={item.id} className="border-border">
                  <TableCell>
                    <div>
                      <p className="font-medium text-foreground">{item.name}</p>
                      {item.genericName && (
                        <p className="text-xs text-muted-foreground">{item.genericName}</p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground font-mono text-xs">{item.batchNumber ?? "N/A"}</TableCell>
                  <TableCell className="text-muted-foreground">{item.category ?? "N/A"}</TableCell>
                  <TableCell className="text-foreground">
                    <span className={item.currentStock < 15 ? "text-destructive font-semibold" : ""}>
                      {item.currentStock}
                    </span>{" "}
                    <span className="text-muted-foreground text-xs">{item.unit}</span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {item.unitPrice != null ? `$${item.unitPrice}` : "N/A"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {item.expiryDate ? formatDate(item.expiryDate) : "N/A"}
                  </TableCell>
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