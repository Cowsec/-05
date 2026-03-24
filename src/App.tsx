import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  RefreshCw, 
  Database, 
  TrendingUp, 
  Users, 
  Activity,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { cn } from './lib/utils';

type TabType = 'overview' | 'longhu' | 'block_trade' | 'shareholder';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [stats, setStats] = useState({ longhu: 0, blockTrade: 0, shareholder: 0, lastSync: '' });
  const [logs, setLogs] = useState<any[]>([]);
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      const json = await res.json();
      setStats(json);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/logs');
      const json = await res.json();
      setLogs(json);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchData = async (type: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/data/${type}`);
      const json = await res.json();
      setData(json.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async (type: string) => {
    setSyncing(true);
    try {
      await fetch(`/api/sync/${type}`, { method: 'POST' });
      await fetchStats();
      await fetchLogs();
      if (activeTab !== 'overview') {
        await fetchData(activeTab);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchLogs();
  }, []);

  useEffect(() => {
    if (activeTab !== 'overview') {
      fetchData(activeTab);
    }
  }, [activeTab]);

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Sidebar */}
      <div className="w-64 bg-slate-900 text-slate-100 flex flex-col">
        <div className="p-6 flex items-center gap-3 border-b border-slate-800">
          <Database className="w-6 h-6 text-blue-400" />
          <h1 className="font-bold text-lg tracking-tight">A股数据终端</h1>
        </div>
        <nav className="flex-1 py-6 px-3 space-y-1">
          <NavItem 
            icon={<BarChart3 size={18} />} 
            label="系统概览" 
            active={activeTab === 'overview'} 
            onClick={() => setActiveTab('overview')} 
          />
          <NavItem 
            icon={<Activity size={18} />} 
            label="龙虎榜数据" 
            active={activeTab === 'longhu'} 
            onClick={() => setActiveTab('longhu')} 
          />
          <NavItem 
            icon={<TrendingUp size={18} />} 
            label="大宗交易" 
            active={activeTab === 'block_trade'} 
            onClick={() => setActiveTab('block_trade')} 
          />
          <NavItem 
            icon={<Users size={18} />} 
            label="股东增减持" 
            active={activeTab === 'shareholder'} 
            onClick={() => setActiveTab('shareholder')} 
          />
        </nav>
        <div className="p-4 border-t border-slate-800 text-xs text-slate-500">
          <p>自动增量更新: 每日 18:00</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <h2 className="text-xl font-semibold text-slate-800">
            {activeTab === 'overview' && '系统概览'}
            {activeTab === 'longhu' && '龙虎榜数据 (10jqka)'}
            {activeTab === 'block_trade' && '大宗交易 (东方财富)'}
            {activeTab === 'shareholder' && '股东增减持 (东方财富)'}
          </h2>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-500 flex items-center gap-1">
              <Clock size={14} /> 最后同步: {stats.lastSync}
            </span>
            <button
              onClick={() => handleSync(activeTab === 'overview' ? 'all' : activeTab)}
              disabled={syncing}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50"
            >
              <RefreshCw size={16} className={cn(syncing && "animate-spin")} />
              {syncing ? '同步中...' : '立即同步数据'}
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-auto p-8">
          {activeTab === 'overview' ? (
            <div className="space-y-6">
              {/* Stats Cards */}
              <div className="grid grid-cols-3 gap-6">
                <StatCard title="龙虎榜记录" value={stats.longhu} icon={<Activity className="text-rose-500" />} />
                <StatCard title="大宗交易记录" value={stats.blockTrade} icon={<TrendingUp className="text-emerald-500" />} />
                <StatCard title="股东增减持记录" value={stats.shareholder} icon={<Users className="text-blue-500" />} />
              </div>

              {/* Logs */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
                  <h3 className="font-semibold text-slate-800">最近同步日志</h3>
                </div>
                <div className="divide-y divide-slate-100 max-h-[400px] overflow-auto">
                  {logs.length === 0 ? (
                    <div className="p-8 text-center text-slate-500">暂无同步日志</div>
                  ) : (
                    logs.map((log) => (
                      <div key={log.id} className="px-6 py-3 flex items-center justify-between hover:bg-slate-50">
                        <div className="flex items-center gap-3">
                          {log.status.includes('SUCCESS') ? (
                            <CheckCircle2 className="text-emerald-500 w-5 h-5" />
                          ) : (
                            <XCircle className="text-rose-500 w-5 h-5" />
                          )}
                          <div>
                            <p className="text-sm font-medium text-slate-800">{log.task_name}</p>
                            <p className="text-xs text-slate-500">{log.sync_time}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-slate-700">新增 {log.records_added} 条</p>
                          {log.message && <p className="text-xs text-slate-500">{log.message}</p>}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
              <div className="overflow-auto flex-1">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0 z-10">
                    {activeTab === 'longhu' && (
                      <tr>
                        <th className="px-6 py-3 font-medium">日期</th>
                        <th className="px-6 py-3 font-medium">代码</th>
                        <th className="px-6 py-3 font-medium">名称</th>
                        <th className="px-6 py-3 font-medium text-right">收盘价</th>
                        <th className="px-6 py-3 font-medium text-right">涨跌幅</th>
                        <th className="px-6 py-3 font-medium text-right">净买入(元)</th>
                        <th className="px-6 py-3 font-medium">上榜原因</th>
                      </tr>
                    )}
                    {activeTab === 'block_trade' && (
                      <tr>
                        <th className="px-6 py-3 font-medium">日期</th>
                        <th className="px-6 py-3 font-medium">代码</th>
                        <th className="px-6 py-3 font-medium">名称</th>
                        <th className="px-6 py-3 font-medium text-right">成交价</th>
                        <th className="px-6 py-3 font-medium text-right">成交量(股)</th>
                        <th className="px-6 py-3 font-medium text-right">成交额(元)</th>
                        <th className="px-6 py-3 font-medium">买方营业部</th>
                        <th className="px-6 py-3 font-medium">卖方营业部</th>
                      </tr>
                    )}
                    {activeTab === 'shareholder' && (
                      <tr>
                        <th className="px-6 py-3 font-medium">日期</th>
                        <th className="px-6 py-3 font-medium">代码</th>
                        <th className="px-6 py-3 font-medium">名称</th>
                        <th className="px-6 py-3 font-medium">股东名称</th>
                        <th className="px-6 py-3 font-medium">变动类型</th>
                        <th className="px-6 py-3 font-medium text-right">变动数量(股)</th>
                        <th className="px-6 py-3 font-medium text-right">变动金额(元)</th>
                      </tr>
                    )}
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td colSpan={10} className="px-6 py-12 text-center text-slate-500">
                          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
                          加载中...
                        </td>
                      </tr>
                    ) : data.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="px-6 py-12 text-center text-slate-500">
                          <AlertCircle className="w-6 h-6 mx-auto mb-2 text-slate-400" />
                          暂无数据，请点击右上角同步
                        </td>
                      </tr>
                    ) : (
                      data.map((row, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          {activeTab === 'longhu' && (
                            <>
                              <td className="px-6 py-3 whitespace-nowrap">{row.date}</td>
                              <td className="px-6 py-3 font-mono text-blue-600">{row.symbol}</td>
                              <td className="px-6 py-3 font-medium">{row.name}</td>
                              <td className="px-6 py-3 text-right">{row.close_price?.toFixed(2)}</td>
                              <td className={cn("px-6 py-3 text-right font-medium", row.change_percent > 0 ? "text-rose-500" : "text-emerald-500")}>
                                {row.change_percent > 0 ? '+' : ''}{row.change_percent?.toFixed(2)}%
                              </td>
                              <td className={cn("px-6 py-3 text-right", row.net_buy > 0 ? "text-rose-500" : "text-emerald-500")}>
                                {(row.net_buy / 10000).toFixed(2)}万
                              </td>
                              <td className="px-6 py-3 text-xs text-slate-600 max-w-xs truncate" title={row.reason}>{row.reason}</td>
                            </>
                          )}
                          {activeTab === 'block_trade' && (
                            <>
                              <td className="px-6 py-3 whitespace-nowrap">{row.date}</td>
                              <td className="px-6 py-3 font-mono text-blue-600">{row.symbol}</td>
                              <td className="px-6 py-3 font-medium">{row.name}</td>
                              <td className="px-6 py-3 text-right">{row.price?.toFixed(2)}</td>
                              <td className="px-6 py-3 text-right">{(row.volume / 10000).toFixed(2)}万</td>
                              <td className="px-6 py-3 text-right">{(row.amount / 10000).toFixed(2)}万</td>
                              <td className="px-6 py-3 text-xs text-slate-600 max-w-[200px] truncate" title={row.buyer}>{row.buyer}</td>
                              <td className="px-6 py-3 text-xs text-slate-600 max-w-[200px] truncate" title={row.seller}>{row.seller}</td>
                            </>
                          )}
                          {activeTab === 'shareholder' && (
                            <>
                              <td className="px-6 py-3 whitespace-nowrap">{row.date}</td>
                              <td className="px-6 py-3 font-mono text-blue-600">{row.symbol}</td>
                              <td className="px-6 py-3 font-medium">{row.name}</td>
                              <td className="px-6 py-3">{row.shareholder}</td>
                              <td className={cn("px-6 py-3 font-medium", row.change_type === '增持' ? "text-rose-500" : "text-emerald-500")}>
                                {row.change_type}
                              </td>
                              <td className="px-6 py-3 text-right">{(row.volume / 10000).toFixed(2)}万</td>
                              <td className="px-6 py-3 text-right">{(row.amount / 10000).toFixed(2)}万</td>
                            </>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
        active 
          ? "bg-blue-600 text-white" 
          : "text-slate-300 hover:bg-slate-800 hover:text-white"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function StatCard({ title, value, icon }: { title: string, value: number, icon: React.ReactNode }) {
  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
      <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
        <p className="text-2xl font-bold text-slate-900">{value.toLocaleString()}</p>
      </div>
    </div>
  );
}
