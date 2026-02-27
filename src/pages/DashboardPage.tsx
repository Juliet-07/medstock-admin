import axios from 'axios';
import { Building2, Users, ClipboardList, AlertTriangle, TrendingUp, Activity, Clock, Package, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { formatDate } from '@/lib/utils';

export default function DashboardPage() {
  const apiURL = import.meta.env.VITE_REACT_APP_BASE_URL;
  const token = localStorage.getItem("medstock_admin_token");

  const getDashboardData = async () => {
    const res = await axios.get(`${apiURL}/admin/dashboard-data`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    return res.data;
  };

  const {
    data: dashboardData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["admin-dashboard-data"],
    queryFn: getDashboardData,
    staleTime: 5 * 60 * 1000,
  });

  // Safely destructure with fallbacks
  const overview = dashboardData?.overview ?? {};
  const pharmacyBreakdown = dashboardData?.pharmacyBreakdown ?? {};
  const recentRequests = dashboardData?.recentRequests ?? [];
  const systemHealth = dashboardData?.systemHealth ?? {};
  const userActivity = dashboardData?.userActivity ?? {};

  // Stat cards from overview
  const stats = [
    {
      label: "Pending Pharmacies",
      value: overview.pendingPharmacies ?? 0,
      icon: ClipboardList,
      accent: "text-warning",
      bg: "bg-warning/10",
    },
    {
      label: "Approved Pharmacies",
      value: overview.approvedPharmacies ?? 0,
      icon: Building2,
      accent: "text-success",
      bg: "bg-success/10",
    },
    {
      label: "Total Users",
      value: (overview.totalManagers ?? 0) + (overview.totalStaff ?? 0),
      icon: Users,
      accent: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Total Medicines",
      value: overview.totalMedicines ?? 0,
      icon: Package,
      accent: "text-destructive",
      bg: "bg-destructive/10",
    },
  ];

  // Pharmacy breakdown for pie chart
  const pharmacyStatusData = [
    { name: "Approved", value: pharmacyBreakdown.approved ?? 0, color: "hsl(168, 70%, 45%)" },
    { name: "Pending", value: pharmacyBreakdown.pending ?? 0, color: "hsl(38, 92%, 50%)" },
    { name: "Rejected", value: pharmacyBreakdown.rejected ?? 0, color: "hsl(0, 72%, 51%)" },
    { name: "Suspended", value: pharmacyBreakdown.suspended ?? 0, color: "hsl(215, 20%, 55%)" },
  ].filter((d) => d.value > 0); // hide zero-value slices

  // User activity bar chart
  const userActivityData = [
    { name: "Last 7d", users: userActivity.newUsersLast7Days ?? 0 },
    { name: "Last 30d", users: userActivity.newUsersLast30Days ?? 0 },
    { name: "Active", users: userActivity.totalActiveUsers ?? 0 },
    { name: "Pending", users: userActivity.totalPendingUsers ?? 0 },
  ];

  // Onboarding breakdown for progress bars
  const totalRequests = recentRequests.length;
  const onboardingBreakdown = [
    { status: "Pending", count: recentRequests.filter((r) => r.status === "PENDING").length, color: "bg-warning" },
    { status: "Approved", count: recentRequests.filter((r) => r.status === "APPROVED").length, color: "bg-success" },
    { status: "Rejected", count: recentRequests.filter((r) => r.status === "REJECTED").length, color: "bg-destructive" },
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "APPROVED": return <CheckCircle className="h-3.5 w-3.5 text-success" />;
      case "PENDING": return <ClipboardList className="h-3.5 w-3.5 text-warning" />;
      case "REJECTED": return <AlertTriangle className="h-3.5 w-3.5 text-destructive" />;
      default: return <Activity className="h-3.5 w-3.5 text-primary" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "APPROVED": return "text-success";
      case "PENDING": return "text-warning";
      case "REJECTED": return "text-destructive";
      default: return "text-muted-foreground";
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground text-sm">Loading dashboard...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <p className="text-destructive text-sm">Failed to load dashboard data.</p>
        <button onClick={() => refetch()} className="text-sm underline text-primary">Retry</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-foreground">Dashboard</h1>
        {/* System health badge */}
        <div className="text-xs text-muted-foreground bg-muted px-3 py-1.5 rounded-full">
          Approval rate: <span className="font-semibold text-foreground">{systemHealth.approvalRate ?? 0}%</span>
        </div>
      </div>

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

      {/* Extra overview stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Active Managers", value: overview.activeManagers ?? 0 },
          { label: "Pending Managers", value: overview.pendingManagers ?? 0 },
          { label: "Total Staff", value: overview.totalStaff ?? 0 },
          { label: "Pending Requests", value: systemHealth.pendingRequestsCount ?? 0 },
        ].map((item, i) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.32 + i * 0.06 }}
            className="glass-card p-4"
          >
            <p className="text-xl font-bold text-foreground">{item.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{item.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* User activity bar chart */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="glass-card p-5"
        >
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-4 w-4 text-primary" />
            <h2 className="font-display text-sm font-semibold text-foreground">User Activity</h2>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={userActivityData} barGap={4}>
              <XAxis dataKey="name" tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: 'hsl(222, 44%, 10%)', border: '1px solid hsl(222, 30%, 16%)', borderRadius: 8, color: 'hsl(210, 40%, 96%)' }}
                cursor={{ fill: 'hsl(222, 30%, 12%)' }}
              />
              <Bar dataKey="users" fill="hsl(168, 70%, 45%)" radius={[4, 4, 0, 0]} name="Users" />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Pharmacy status pie */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-5"
        >
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="h-4 w-4 text-primary" />
            <h2 className="font-display text-sm font-semibold text-foreground">Pharmacy Status</h2>
          </div>
          <div className="flex items-center justify-center gap-6 flex-col sm:flex-row">
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={pharmacyStatusData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={3} dataKey="value">
                  {pharmacyStatusData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: 'hsl(222, 44%, 10%)', border: '1px solid hsl(222, 30%, 16%)', borderRadius: 8, color: 'hsl(210, 40%, 96%)' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {pharmacyStatusData.map((d) => (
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
        {/* Recent requests */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="glass-card p-5 lg:col-span-2"
        >
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-4 w-4 text-primary" />
            <h2 className="font-display text-sm font-semibold text-foreground">Recent Requests</h2>
          </div>
          <div className="space-y-3">
            {recentRequests.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No recent requests</p>
            ) : recentRequests.map((req) => (
              <div key={req.id} className="flex items-center gap-3 rounded-md bg-muted/50 px-3 py-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  {getStatusIcon(req.status)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{req.pharmacyName}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {req.managerName} · {req.location}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className={`text-xs font-semibold ${getStatusColor(req.status)}`}>
                    {req.status}
                  </span>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDate(req.createdAt ?? req.submittedAt)}
                  </span>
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
                    style={{ width: totalRequests > 0 ? `${(item.count / totalRequests) * 100}%` : "0%" }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-border">
            <p className="text-xs text-muted-foreground">Total requests</p>
            <p className="text-xl font-bold text-foreground">{totalRequests}</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}