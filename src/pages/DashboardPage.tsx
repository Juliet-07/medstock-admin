import { Building2, Users, ClipboardList, AlertTriangle, TrendingUp, Activity, Clock, Package } from 'lucide-react';
import { mockOnboardingRequests, mockPharmacies, mockUsers, mockInventory } from '@/data/mockData';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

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

// Chart data
const pharmacyStaffData = mockPharmacies.map((p) => ({
  name: p.name.split(' ')[0],
  managers: p.managersCount,
  staff: p.staffCount,
}));

const allInventory = Object.values(mockInventory).flat();
const inventoryStatusData = [
  { name: 'In Stock', value: allInventory.filter((i) => i.status === 'in-stock').length, color: 'hsl(168, 70%, 45%)' },
  { name: 'Low Stock', value: allInventory.filter((i) => i.status === 'low-stock').length, color: 'hsl(38, 92%, 50%)' },
  { name: 'Expired', value: allInventory.filter((i) => i.status === 'expired').length, color: 'hsl(0, 72%, 51%)' },
];

const recentActivity = [
  { action: 'New onboarding request', detail: 'MediCare Express', time: '2 hours ago', icon: ClipboardList },
  { action: 'Pharmacy approved', detail: 'WellCare Drugs', time: '2 days ago', icon: Building2 },
  { action: 'Request rejected', detail: 'QuickRx', time: '2 weeks ago', icon: AlertTriangle },
  { action: 'Manager created', detail: 'Maria Lopez → WellCare', time: '2 weeks ago', icon: Users },
];

const onboardingBreakdown = [
  { status: 'Pending', count: mockOnboardingRequests.filter((r) => r.status === 'pending').length, color: 'bg-warning' },
  { status: 'Approved', count: mockOnboardingRequests.filter((r) => r.status === 'approved').length, color: 'bg-success' },
  { status: 'Rejected', count: mockOnboardingRequests.filter((r) => r.status === 'rejected').length, color: 'bg-destructive' },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-foreground">Dashboard</h1>

      {/* Stats cards */}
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

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Staff per pharmacy */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="glass-card p-5"
        >
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-4 w-4 text-primary" />
            <h2 className="font-display text-sm font-semibold text-foreground">Staff per Pharmacy</h2>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={pharmacyStaffData} barGap={4}>
              <XAxis dataKey="name" tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: 'hsl(222, 44%, 10%)', border: '1px solid hsl(222, 30%, 16%)', borderRadius: 8, color: 'hsl(210, 40%, 96%)' }}
                cursor={{ fill: 'hsl(222, 30%, 12%)' }}
              />
              <Bar dataKey="managers" fill="hsl(168, 70%, 45%)" radius={[4, 4, 0, 0]} name="Managers" />
              <Bar dataKey="staff" fill="hsl(222, 30%, 40%)" radius={[4, 4, 0, 0]} name="Staff" />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Inventory status pie */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-5"
        >
          <div className="flex items-center gap-2 mb-4">
            <Package className="h-4 w-4 text-primary" />
            <h2 className="font-display text-sm font-semibold text-foreground">Inventory Overview</h2>
          </div>
          <div className="flex items-center justify-center gap-6 flex-col sm:flex-row">
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={inventoryStatusData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={3} dataKey="value">
                  {inventoryStatusData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: 'hsl(222, 44%, 10%)', border: '1px solid hsl(222, 30%, 16%)', borderRadius: 8, color: 'hsl(210, 40%, 96%)' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {inventoryStatusData.map((d) => (
                <div key={d.name} className="flex items-center gap-2 text-sm">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                  <span className="text-muted-foreground">{d.name}</span>
                  <span className="font-semibold text-foreground ml-auto">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Recent activity */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="glass-card p-5 lg:col-span-2"
        >
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-4 w-4 text-primary" />
            <h2 className="font-display text-sm font-semibold text-foreground">Recent Activity</h2>
          </div>
          <div className="space-y-3">
            {recentActivity.map((item, i) => (
              <div key={i} className="flex items-center gap-3 rounded-md bg-muted/50 px-3 py-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  <item.icon className="h-3.5 w-3.5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{item.action}</p>
                  <p className="text-xs text-muted-foreground truncate">{item.detail}</p>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                  <Clock className="h-3 w-3" />
                  {item.time}
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Onboarding breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-5"
        >
          <div className="flex items-center gap-2 mb-4">
            <ClipboardList className="h-4 w-4 text-primary" />
            <h2 className="font-display text-sm font-semibold text-foreground">Requests Breakdown</h2>
          </div>
          <div className="space-y-3">
            {onboardingBreakdown.map((item) => (
              <div key={item.status} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{item.status}</span>
                  <span className="font-semibold text-foreground">{item.count}</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{ width: `${(item.count / mockOnboardingRequests.length) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-border">
            <p className="text-xs text-muted-foreground">Total requests</p>
            <p className="text-xl font-bold text-foreground">{mockOnboardingRequests.length}</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
