import { useState } from 'react';
import { mockUsers } from '@/data/mockData';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import StatusBadge from '@/components/StatusBadge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { mockPharmacies } from '@/data/mockData';
import { useIsMobile } from '@/hooks/use-mobile';

export default function UsersPage() {
  const apiURL = import.meta.env.VITE_REACT_APP_BASE_URL;
  const token = localStorage.getItem("medstock_admin_token");
  const [users1, setUsers] = useState(mockUsers);
  const [showCreate, setShowCreate] = useState(false);
  const [filter, setFilter] = useState<'all' | 'manager' | 'staff'>('all');
  const isMobile = useIsMobile();


  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const pharmacy = mockPharmacies.find((p) => p.id === fd.get('pharmacyId'));
    setUsers((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        name: fd.get('name') as string,
        email: fd.get('email') as string,
        role: 'manager' as const,
        pharmacyName: pharmacy?.name || '',
        pharmacyId: fd.get('pharmacyId') as string,
        status: 'active' as const,
        createdAt: new Date().toISOString(),
      },
    ]);
    setShowCreate(false);
  };

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const getRequests = async () => {
    const res = await axios.get(`${apiURL}/admin/users`, {
      headers: authHeaders,
    });
    // console.log(res.data)
    return res.data;
  };

  const {
    data: users = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["users-data"],
    queryFn: getRequests,
    staleTime: 5 * 60 * 1000,
  });

  const filtered = filter === 'all' ? users : users.filter((u) => u.role === filter);
  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <h1 className="font-display text-2xl font-bold text-foreground">Users</h1>
        <div className="flex gap-2">
          <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
            <SelectTrigger className="w-32 bg-muted border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="MANAGER">Managers</SelectItem>
              <SelectItem value="STAFF">Staff</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" className="gap-1.5 hidden" onClick={() => setShowCreate(true)}>
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Create Manager</span>
            <span className="sm:hidden">Create</span>
          </Button>
        </div>
      </div>

      {isMobile ? (
        <div className="space-y-3">
          {filtered.map((user) => (
            <motion.div key={user.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="font-medium text-foreground text-sm">{user?.firstName + " " + user?.lastName}</p>
                <StatusBadge status={user?.status} />
              </div>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground capitalize">{user.role}</span>
                <span className="text-xs text-muted-foreground">· {user?.pharmacy?.name}</span>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">Name</TableHead>
                <TableHead className="text-muted-foreground">Email</TableHead>
                <TableHead className="text-muted-foreground">Role</TableHead>
                <TableHead className="text-muted-foreground">Pharmacy</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((user) => (
                <TableRow key={user.id} className="border-border">
                  <TableCell className="font-medium text-foreground">{user?.firstName + " " + user?.lastName}</TableCell>
                  <TableCell className="text-muted-foreground">{user?.email}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground capitalize">{user?.role}</span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{user?.pharmacy?.name}</TableCell>
                  <TableCell><StatusBadge status={user?.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </motion.div>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="bg-card border-border max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-foreground">Create Manager</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-muted-foreground">Full Name</Label>
              <Input name="name" required className="bg-muted border-border" />
            </div>
            <div className="space-y-2">
              <Label className="text-muted-foreground">Email</Label>
              <Input name="email" type="email" required className="bg-muted border-border" />
            </div>
            <div className="space-y-2">
              <Label className="text-muted-foreground">Pharmacy</Label>
              <Select name="pharmacyId" required>
                <SelectTrigger className="bg-muted border-border">
                  <SelectValue placeholder="Select pharmacy" />
                </SelectTrigger>
                <SelectContent>
                  {mockPharmacies.filter((p) => p.status === 'active').map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full">Create</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
