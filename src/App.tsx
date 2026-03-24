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
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Download,
  ArrowUpDown,
  Search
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
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [branchData, setBranchData] = useState<Record<string, any[]>>({});
  const [filterText, setFilterText] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);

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

  const toggleRow = async (row: any) => {
    if (activeTab !== 'longhu') return;
    
    const key = `${row.date}-${row.symbol}-${row.reason}`;
    const isExpanded = expandedRows[key];
    
    setExpandedRows(prev => ({ ...prev, [key]: !isExpanded }));
    
    if (!isExpanded && !branchData[key]) {
      try {
        const res = await fetch(`/api/data/longhu_branches?date=${row.date}&symbol=${row.symbol}&reason=${encodeURIComponent(row.reason)}`);
        const json = await res.json();
        setBranchData(prev => ({ ...prev, [key]: json }));
      } catch (e) {
        console.error(e);
      }
    }
  };

  const getTopBranches = (branches: any[] | undefined, type: 'buy' | 'sell') => {
    if (!branches) return [];
    const filtered = branches.filter(b => b.type === type);
    const sorted = [...filtered].sort((a, b) => 
      type === 'buy' ? b.buy_amount - a.buy_amount : b.sell_amount - a.sell_amount
    );
    return sorted.slice(0, 5);
  };

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'desc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = 'asc';
    }
    setSortConfig({ key, direction });
  };

  const handleDownload = () => {
    if (processedData.length === 0) return;
    
    const headers = Object.keys(processedData[0]).filter(k => k !== 'id');
    const csvRows = [
      headers.join(','),
      ...processedData.map(row => 
        headers.map(header => {
          const val = row[header];
          return typeof val === 'string' ? `"${val.replace(/"/g, '""')}"` : val;
        }).join(',')
      )
    ];
    
    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeTab}_data.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const processedData = React.useMemo(() => {
    let result = [...data];
    
    if (filterText) {
      const lowerFilter = filterText.toLowerCase();
      result = result.filter(item => 
        (item.symbol && item.symbol.toLowerCase().includes(lowerFilter)) ||
        (item.name && item.name.toLowerCase().includes(lowerFilter))
      );
    }
    
    if (sortConfig) {
      result.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === 'asc' ? -1 : 1;
        if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    
    return result;
  }, [data, filterText, sortConfig]);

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
              {/* Toolbar */}
              <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input 
                    type="text" 
                    placeholder="搜索代码或名称..." 
                    value={filterText}
                    onChange={e => setFilterText(e.target.value)}
                    className="pl-9 pr-4 py-1.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
                  />
                </div>
                <button 
                  onClick={handleDownload}
                  disabled={processedData.length === 0}
                  className="flex items-center gap-2 px-3 py-1.5 border border-slate-300 rounded-md text-sm hover:bg-slate-50 transition-colors disabled:opacity-50"
                >
                  <Download size={16} />
                  导出 CSV
                </button>
              </div>

              <div className="overflow-auto flex-1">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0 z-10 shadow-sm">
                    {activeTab === 'longhu' && (
                      <tr>
                        <th className="px-6 py-3 font-medium w-10"></th>
                        <SortableHeader label="日期" sortKey="date" sortConfig={sortConfig} onSort={handleSort} />
                        <SortableHeader label="代码" sortKey="symbol" sortConfig={sortConfig} onSort={handleSort} />
                        <SortableHeader label="名称" sortKey="name" sortConfig={sortConfig} onSort={handleSort} />
                        <SortableHeader label="收盘价" sortKey="close_price" sortConfig={sortConfig} onSort={handleSort} align="right" />
                        <SortableHeader label="涨跌幅" sortKey="change_percent" sortConfig={sortConfig} onSort={handleSort} align="right" />
                        <SortableHeader label="净买入(元)" sortKey="net_buy" sortConfig={sortConfig} onSort={handleSort} align="right" />
                        <th className="px-6 py-3 font-medium">上榜原因</th>
                      </tr>
                    )}
                    {activeTab === 'block_trade' && (
                      <tr>
                        <SortableHeader label="日期" sortKey="date" sortConfig={sortConfig} onSort={handleSort} />
                        <SortableHeader label="代码" sortKey="symbol" sortConfig={sortConfig} onSort={handleSort} />
                        <SortableHeader label="名称" sortKey="name" sortConfig={sortConfig} onSort={handleSort} />
                        <SortableHeader label="成交价" sortKey="price" sortConfig={sortConfig} onSort={handleSort} align="right" />
                        <SortableHeader label="成交量(股)" sortKey="volume" sortConfig={sortConfig} onSort={handleSort} align="right" />
                        <SortableHeader label="成交额(元)" sortKey="amount" sortConfig={sortConfig} onSort={handleSort} align="right" />
                        <th className="px-6 py-3 font-medium">买方营业部</th>
                        <th className="px-6 py-3 font-medium">卖方营业部</th>
                      </tr>
                    )}
                    {activeTab === 'shareholder' && (
                      <tr>
                        <SortableHeader label="日期" sortKey="date" sortConfig={sortConfig} onSort={handleSort} />
                        <SortableHeader label="代码" sortKey="symbol" sortConfig={sortConfig} onSort={handleSort} />
                        <SortableHeader label="名称" sortKey="name" sortConfig={sortConfig} onSort={handleSort} />
                        <th className="px-6 py-3 font-medium">股东名称</th>
                        <th className="px-6 py-3 font-medium">变动类型</th>
                        <SortableHeader label="变动数量(股)" sortKey="volume" sortConfig={sortConfig} onSort={handleSort} align="right" />
                        <SortableHeader label="变动金额(元)" sortKey="amount" sortConfig={sortConfig} onSort={handleSort} align="right" />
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
                    ) : processedData.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="px-6 py-12 text-center text-slate-500">
                          <AlertCircle className="w-6 h-6 mx-auto mb-2 text-slate-400" />
                          暂无数据，请尝试同步或更改筛选条件
                        </td>
                      </tr>
                    ) : (
                      processedData.map((row, i) => {
                        const rowKey = `${row.date}-${row.symbol}-${row.reason}`;
                        const isExpanded = expandedRows[rowKey];
                        
                        return (
                          <React.Fragment key={i}>
                            <tr 
                              className={cn("hover:bg-slate-50", activeTab === 'longhu' && "cursor-pointer")}
                              onClick={() => toggleRow(row)}
                            >
                              {activeTab === 'longhu' && (
                                <>
                                  <td className="px-6 py-3 text-slate-400">
                                    {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                  </td>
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
                            {activeTab === 'longhu' && isExpanded && (
                              <tr className="bg-slate-50 border-b border-slate-200">
                                <td colSpan={8} className="p-0">
                                  <div className="p-6 grid grid-cols-2 gap-8 shadow-inner bg-slate-100/50">
                                    {/* Buyers Table */}
                                    <div>
                                      <h4 className="font-semibold text-rose-600 mb-3 flex items-center gap-2">买入金额最大的前5名营业部</h4>
                                      <table className="w-full text-xs text-left bg-white rounded-lg overflow-hidden shadow-sm border border-slate-200">
                                        <thead className="bg-slate-50 text-slate-500">
                                          <tr>
                                            <th className="px-3 py-2">营业部名称</th>
                                            <th className="px-3 py-2 text-right">买入额(万)</th>
                                            <th className="px-3 py-2 text-right">卖出额(万)</th>
                                            <th className="px-3 py-2 text-right">净额(万)</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                          {getTopBranches(branchData[rowKey], 'buy').map((b, idx) => (
                                            <tr key={idx}>
                                              <td className="px-3 py-2 text-slate-700 truncate max-w-[200px]" title={b.branch_name}>{b.branch_name}</td>
                                              <td className="px-3 py-2 text-right text-rose-500">{(b.buy_amount / 10000).toFixed(2)}</td>
                                              <td className="px-3 py-2 text-right text-emerald-500">{(b.sell_amount / 10000).toFixed(2)}</td>
                                              <td className="px-3 py-2 text-right font-medium">{(b.net_amount / 10000).toFixed(2)}</td>
                                            </tr>
                                          ))}
                                          {(!branchData[rowKey] || branchData[rowKey].length === 0) && (
                                            <tr><td colSpan={4} className="px-3 py-4 text-center text-slate-400">暂无营业部明细数据</td></tr>
                                          )}
                                        </tbody>
                                      </table>
                                    </div>
                                    {/* Sellers Table */}
                                    <div>
                                      <h4 className="font-semibold text-emerald-600 mb-3 flex items-center gap-2">卖出金额最大的前5名营业部</h4>
                                      <table className="w-full text-xs text-left bg-white rounded-lg overflow-hidden shadow-sm border border-slate-200">
                                        <thead className="bg-slate-50 text-slate-500">
                                          <tr>
                                            <th className="px-3 py-2">营业部名称</th>
                                            <th className="px-3 py-2 text-right">买入额(万)</th>
                                            <th className="px-3 py-2 text-right">卖出额(万)</th>
                                            <th className="px-3 py-2 text-right">净额(万)</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                          {getTopBranches(branchData[rowKey], 'sell').map((b, idx) => (
                                            <tr key={idx}>
                                              <td className="px-3 py-2 text-slate-700 truncate max-w-[200px]" title={b.branch_name}>{b.branch_name}</td>
                                              <td className="px-3 py-2 text-right text-rose-500">{(b.buy_amount / 10000).toFixed(2)}</td>
                                              <td className="px-3 py-2 text-right text-emerald-500">{(b.sell_amount / 10000).toFixed(2)}</td>
                                              <td className="px-3 py-2 text-right font-medium">{(b.net_amount / 10000).toFixed(2)}</td>
                                            </tr>
                                          ))}
                                          {(!branchData[rowKey] || branchData[rowKey].length === 0) && (
                                            <tr><td colSpan={4} className="px-3 py-4 text-center text-slate-400">暂无营业部明细数据</td></tr>
                                          )}
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })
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

function SortableHeader({ 
  label, 
  sortKey, 
  sortConfig, 
  onSort, 
  align = 'left' 
}: { 
  label: string, 
  sortKey: string, 
  sortConfig: { key: string, direction: 'asc' | 'desc' } | null, 
  onSort: (key: string) => void,
  align?: 'left' | 'right'
}) {
  const isActive = sortConfig?.key === sortKey;
  
  return (
    <th 
      className={cn(
        "px-6 py-3 font-medium cursor-pointer hover:bg-slate-100 transition-colors select-none group",
        align === 'right' && "text-right"
      )}
      onClick={() => onSort(sortKey)}
    >
      <div className={cn("flex items-center gap-1", align === 'right' && "justify-end")}>
        {label}
        <ArrowUpDown 
          className={cn(
            "w-3 h-3 transition-opacity",
            isActive ? "opacity-100 text-blue-600" : "opacity-0 group-hover:opacity-50"
          )} 
        />
      </div>
    </th>
  );
}
