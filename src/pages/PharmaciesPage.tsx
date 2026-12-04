import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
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
import { motion } from "framer-motion";
import { Package, CreditCard } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

export default function PharmaciesPage() {
  const apiURL = import.meta.env.VITE_REACT_APP_BASE_URL;
  const token = localStorage.getItem("medstock_admin_token");
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const getRequests = async () => {
    const res = await axios.get(`${apiURL}/admin/pharmacies`, {
      headers: authHeaders,
    });
    // console.log(res.data)
    return res.data;
  };

  const {
    data: pharmacies = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["pharmacy-data"],
    queryFn: getRequests,
    staleTime: 5 * 60 * 1000,
  });
  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-foreground mb-6">
        Pharmacies
      </h1>

      {isMobile ? (
        <div className="space-y-3">
          {pharmacies.map((ph) => (
            <motion.div
              key={ph.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass-card p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <p className="font-medium text-foreground text-sm">{ph.name}</p>
                <StatusBadge status={ph.status} />
              </div>
              <p className="text-xs text-muted-foreground">{ph.location}</p>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>{ph?.staffCount} staff</span>
                {ph?.subscription && (
                  <span>
                    {ph.subscription.planName} ·{" "}
                    {ph.subscription.status.toLowerCase()}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="flex-1 mt-1 gap-1.5"
                  onClick={() => navigate(`/pharmacies/${ph.id}/inventory`)}
                >
                  <Package className="h-3.5 w-3.5" /> Inventory
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="flex-1 mt-1 gap-1.5"
                  onClick={() => navigate(`/pharmacies/${ph.id}/subscription`)}
                >
                  <CreditCard className="h-3.5 w-3.5" /> Plan
                </Button>
              </div>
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
                <TableHead className="text-muted-foreground">Name</TableHead>
                <TableHead className="text-muted-foreground">
                  Contact Email
                </TableHead>
                <TableHead className="text-muted-foreground">Staff</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="text-muted-foreground">Plan</TableHead>
                <TableHead className="text-muted-foreground w-44"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pharmacies.map((ph) => (
                <TableRow key={ph.id} className="border-border">
                  <TableCell>
                    <div>
                      <p className="font-medium text-foreground">{ph.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {ph.location}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {ph.contactEmail}
                  </TableCell>
                  <TableCell className="text-foreground">
                    {ph?.staffCount}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={ph.status} />
                  </TableCell>
                  <TableCell>
                    {ph.subscription ? (
                      <div className="flex items-center gap-2">
                        <span className="text-foreground">
                          {ph.subscription.planName}
                        </span>
                        <StatusBadge status={ph.subscription.status} />
                      </div>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1.5 text-muted-foreground hover:text-foreground"
                        onClick={() =>
                          navigate(`/pharmacies/${ph.id}/inventory`)
                        }
                      >
                        <Package className="h-3.5 w-3.5" /> Inventory
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1.5 text-muted-foreground hover:text-foreground"
                        onClick={() =>
                          navigate(`/pharmacies/${ph.id}/subscription`)
                        }
                      >
                        <CreditCard className="h-3.5 w-3.5" /> Plan
                      </Button>
                    </div>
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
