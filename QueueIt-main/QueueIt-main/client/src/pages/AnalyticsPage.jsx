import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import {
  Download,
  Users,
  Clock,
  Zap,
  TrendingUp,
  Star,
  AlertCircle,
  BarChart3,
  Calendar,
  CheckCircle2
} from 'lucide-react';

export const AnalyticsPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/admin/stats/queue');
      if (res.data.success) {
        setStats(res.data.stats);
      }
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      setExporting(true);
      const res = await axios.get('/api/admin/stats/queue?format=csv', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `queueit_logs_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Failed to export CSV:', err);
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-sm text-slate-400">Aggregating queue throughput and performance metrics...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header & Export Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-2">
            <BarChart3 size={14} />
            <span>Operations & Throughput Intelligence</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white">System Analytics</h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time insights into wait times, counter velocity, customer satisfaction, and peak congestion hours.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          disabled={exporting}
          className="btn-primary py-2.5 px-4 text-xs font-bold flex items-center gap-2 self-start sm:self-auto"
        >
          <Download size={16} />
          <span>{exporting ? 'Generating CSV...' : 'Export Session Logs (CSV)'}</span>
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Total Served */}
        <div className="glass-panel p-5 border-emerald-500/20 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
            <span>Total Served Today</span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <Users size={18} />
            </span>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-white">
              {stats?.totalServed || 0}
            </div>
            <div className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1">
              <CheckCircle2 size={12} />
              <span>{stats?.totalCustomers || 0} Total Sessions Logged</span>
            </div>
          </div>
        </div>

        {/* Average Wait Time */}
        <div className="glass-panel p-5 border-amber-500/20 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
            <span>Average Wait Time</span>
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Clock size={18} />
            </span>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-amber-400">
              {stats?.averageWaitMinutes || 0}m
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {stats?.averageWaitSeconds || 0}s average queue duration
            </div>
          </div>
        </div>

        {/* Average Service Time */}
        <div className="glass-panel p-5 border-indigo-500/20 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
            <span>Average Service Time</span>
            <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
              <Zap size={18} />
            </span>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-indigo-300">
              {stats?.averageServiceMinutes || 0}m
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {stats?.averageServiceSeconds || 0}s per customer transaction
            </div>
          </div>
        </div>

        {/* Customer Satisfaction */}
        <div className="glass-panel p-5 border-purple-500/20 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
            <span>Customer CSAT Rating</span>
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Star size={18} />
            </span>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-white flex items-center gap-1.5">
              <span>{stats?.averageRating || '5.0'}</span>
              <span className="text-sm font-normal text-slate-400">/ 5.0</span>
            </div>
            <div className="text-[11px] text-indigo-300 mt-1">
              Based on {stats?.totalRatingsCount || 0} verified customer ratings
            </div>
          </div>
        </div>
      </div>

      {/* Hourly Peak Rush Chart */}
      <div className="glass-panel p-6 border-white/10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-bold text-white">Peak Congestion & Rush Hours</h3>
            <p className="text-xs text-slate-400">Hourly breakdown of visitor footfall and counter volume (8:00 AM - 9:00 PM)</p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
            Daily Distribution
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats?.peakHoursData || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="hour" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: 'rgba(99,102,241,0.4)',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px'
                }}
              />
              <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} name="Customers" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Activity Log Table */}
      <div className="glass-panel overflow-hidden border-white/10">
        <div className="p-5 border-b border-white/10">
          <h3 className="text-lg font-bold text-white">Recent Completed Sessions</h3>
          <p className="text-xs text-slate-400">Chronological history of completed queue transactions</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 uppercase font-semibold border-b border-white/10">
              <tr>
                <th className="py-3 px-4">Token #</th>
                <th className="py-3 px-4">Counter & Venue</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Wait Time</th>
                <th className="py-3 px-4">Service Time</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200">
              {stats?.recentLogs?.map((log) => (
                <tr key={log._id} className="hover:bg-white/5 transition">
                  <td className="py-3 px-4 font-bold text-white">
                    {log.displayToken}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-100">{log.queueName}</div>
                    <div className="text-[10px] text-slate-400">{log.venueName}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-300">
                    {log.userName || 'Guest'}
                  </td>
                  <td className="py-3 px-4 text-amber-300 font-medium">
                    {Math.round(log.waitDurationSeconds / 60)}m {log.waitDurationSeconds % 60}s
                  </td>
                  <td className="py-3 px-4 text-indigo-300 font-medium">
                    {Math.round(log.serviceDurationSeconds / 60)}m {log.serviceDurationSeconds % 60}s
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`badge-status ${
                        log.status === 'served' ? 'badge-served' : 'badge-skipped'
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {log.rating ? (
                      <div className="flex items-center gap-1 text-amber-400 font-bold">
                        <span>★ {log.rating}</span>
                      </div>
                    ) : (
                      <span className="text-slate-500">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;
