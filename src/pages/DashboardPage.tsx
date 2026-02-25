import { Building2, Users, ClipboardList, AlertTriangle } from 'lucide-react';
import { mockOnboardingRequests, mockPharmacies, mockUsers } from '@/data/mockData';
import { motion } from 'framer-motion';

const stats = [
  {
    label: 'Pending Requests',
    value: mockOnboardingRequests.filter((r) => r.status === 'pending').length,
    icon: ClipboardList,
    accent: 'text-warning',
    bg: 'bg-warning/10',
  },
  {
    label: 'Active Pharmacies',
    value: mockPharmacies.filter((p) => p.status === 'active').length,
    icon: Building2,
    accent: 'text-success',
    bg: 'bg-success/10',
  },
  {
    label: 'Total Users',
    value: mockUsers.length,
    icon: Users,
    accent: 'text-primary',
    bg: 'bg-primary/10',
  },
  {
    label: 'Suspended',
    value: mockPharmacies.filter((p) => p.status === 'suspended').length,
    icon: AlertTriangle,
    accent: 'text-destructive',
    bg: 'bg-destructive/10',
  },
];

export default function DashboardPage() {
  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-foreground mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="glass-card p-5"
          >
            <div className="flex items-center gap-3">
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${stat.bg}`}>
                <stat.icon className={`h-4 w-4 ${stat.accent}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
