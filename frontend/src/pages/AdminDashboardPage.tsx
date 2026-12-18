import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  CreditCard,
  IndianRupee,
  MapPin,
  PlusCircle,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client';
import {
  ActivityLogEntry,
  AdminOverview,
  BalanceSheet,
  PaymentRecord,
  UserActivityReport,
} from '../types';

const PIE_COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export const AdminDashboardPage: React.FC = () => {
  const [tab, setTab] = useState<'finance' | 'users' | 'payments'>('finance');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [balanceSheet, setBalanceSheet] = useState<BalanceSheet | null>(null);
  const [users, setUsers] = useState<UserActivityReport[]>([]);
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  // Ledger Entry Form
  const [entryType, setEntryType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [category, setCategory] = useState('GEMINI_API');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [savingEntry, setSavingEntry] = useState(false);

  const loadAdminData = async () => {
    const [ovRes, bsRes, uRes, logRes, payRes] = await Promise.all([
      api.get<AdminOverview>('/admin/overview'),
      api.get<BalanceSheet>('/admin/balance-sheet'),
      api.get<UserActivityReport[]>('/admin/users'),
      api.get<ActivityLogEntry[]>('/admin/activity-logs'),
      api.get<PaymentRecord[]>('/admin/payments'),
    ]);
    setOverview(ovRes.data);
    setBalanceSheet(bsRes.data);
    setUsers(uRes.data);
    setLogs(logRes.data);
    setPayments(payRes.data);
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleAddLedgerEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEntry(true);
    try {
      await api.post('/admin/ledger', {
        entryType,
        category,
        amount: Number(amount),
        description,
      });
      setAmount('');
      setDescription('');
      await loadAdminData();
    } finally {
      setSavingEntry(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Portal &amp; Financial Analytics</h1>
          <p className="text-sm text-slate-500">Role-protected dashboard (`ROLE_ADMIN`)</p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            onClick={() => setTab('finance')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === 'finance' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            Balance Sheet
          </button>
          <button
            onClick={() => setTab('users')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === 'users' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="h-4 w-4" />
            Users &amp; Logs
          </button>
          <button
            onClick={() => setTab('payments')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === 'payments' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <CreditCard className="h-4 w-4" />
            Transactions
          </button>
        </div>
      </div>

      {/* Overview KPIs */}
      {overview && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
              <span>Total Income</span>
              <IndianRupee className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-700">
              ₹{overview.totalIncome.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-500">{overview.totalPayments} payment(s)</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
              <span>Total Expenses</span>
              <IndianRupee className="h-4 w-4 text-red-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-red-600">
              ₹{overview.totalExpenses.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-500">API, Hosting &amp; Refunds</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
              <span>Net Profit</span>
              <TrendingUp className="h-4 w-4 text-brand-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              ₹{overview.netProfit.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-500">Live ledger balance</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
              <span>Platform Activity</span>
              <MapPin className="h-4 w-4 text-purple-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {overview.totalUsers} Users • {overview.totalTours} Tours
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {overview.totalLocationsLogged} GPS check-ins logged
            </p>
          </div>
        </div>
      )}

      {/* TAB 1: BALANCE SHEET & CHARTS */}
      {tab === 'finance' && balanceSheet && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
              <h2 className="mb-4 text-base font-bold text-slate-900">Income vs Expenses Timeline</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={balanceSheet.dailySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="income" name="Income (₹)" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expense" name="Expense (₹)" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
              <h2 className="mb-4 text-base font-bold text-slate-900">Breakdown by Category</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={balanceSheet.categoryBreakdown}
                      dataKey="total"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={85}
                      label
                    >
                      {balanceSheet.categoryBreakdown.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Add Expense / Income Form */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
              <div className="mb-4 flex items-center gap-2">
                <PlusCircle className="h-5 w-5 text-brand-600" />
                <h2 className="text-base font-bold text-slate-900">Log Ledger Entry</h2>
              </div>
              <form onSubmit={handleAddLedgerEntry} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Type</label>
                  <select
                    value={entryType}
                    onChange={(e) => setEntryType(e.target.value as 'EXPENSE' | 'INCOME')}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="EXPENSE">EXPENSE (API / Hosting / Refund)</option>
                    <option value="INCOME">INCOME (Manual / Offline)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Category</label>
                  <input
                    type="text"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="GEMINI_API, CLOUD_HOSTING, REFUND"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Amount (INR)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Description</label>
                  <input
                    type="text"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Monthly cloud database bill"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingEntry}
                  className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {savingEntry ? 'Saving...' : 'Add to Balance Sheet'}
                </button>
              </form>
            </div>

            {/* Ledger Table */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
              <h2 className="mb-4 text-base font-bold text-slate-900">Financial Ledger</h2>
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Type</th>
                      <th className="py-2 pr-3">Category</th>
                      <th className="py-2 pr-3">Description</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {balanceSheet.entries.map((e) => (
                      <tr key={e.id}>
                        <td className="py-2.5 pr-3 text-xs text-slate-500">{e.entryDate}</td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              e.entryType === 'INCOME'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {e.entryType}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-xs font-medium text-slate-700">{e.category}</td>
                        <td className="py-2.5 pr-3 text-xs text-slate-600">{e.description}</td>
                        <td
                          className={`py-2.5 text-right font-semibold ${
                            e.entryType === 'INCOME' ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {e.entryType === 'INCOME' ? '+' : '-'}₹{e.amount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USERS & ACTIVITY LOGS */}
      {tab === 'users' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-slate-900">Registered Users &amp; Usage</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Email</th>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2 pr-4">Subscription</th>
                    <th className="py-2 pr-4">Tours</th>
                    <th className="py-2">GPS Check-ins</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 pr-4 font-medium text-slate-900">{u.name}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{u.email}</td>
                      <td className="py-2.5 pr-4 text-xs">{u.role}</td>
                      <td className="py-2.5 pr-4">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          {u.subscriptionStatus}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 font-semibold">{u.tourCount}</td>
                      <td className="py-2.5 font-semibold">{u.locationCheckinsCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Activity className="h-5 w-5 text-brand-600" />
              <h2 className="text-base font-bold text-slate-900">Recent App Activity Logs</h2>
            </div>
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Time</th>
                    <th className="py-2 pr-3">User</th>
                    <th className="py-2 pr-3">Action</th>
                    <th className="py-2 pr-3">Endpoint</th>
                    <th className="py-2">Metadata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 pr-3 text-slate-500">
                        {new Date(l.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2 pr-3 font-medium text-slate-800">{l.userEmail}</td>
                      <td className="py-2 pr-3">
                        <span className="rounded bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">
                          {l.action}
                        </span>
                      </td>
                      <td className="py-2 pr-3 font-mono text-slate-600">{l.endpoint}</td>
                      <td className="py-2 text-slate-500">{l.metadata}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PAYMENTS HISTORY */}
      {tab === 'payments' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-base font-bold text-slate-900">All Razorpay Transactions</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">User</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Method</th>
                  <th className="py-2 pr-4">Gateway Ref</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4">
                      <p className="font-medium text-slate-900">{p.userName}</p>
                      <p className="text-xs text-slate-500">{p.userEmail}</p>
                    </td>
                    <td className="py-2.5 pr-4 text-xs font-semibold">{p.type}</td>
                    <td className="py-2.5 pr-4 text-xs">{p.paymentMethod}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">{p.gatewayRefId}</td>
                    <td className="py-2.5 pr-4 font-semibold">₹{p.amount}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          p.status === 'SUCCESS'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-xs text-slate-500">
                      {new Date(p.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
