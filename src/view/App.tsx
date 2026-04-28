import React, { useState, useEffect, useCallback } from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  MessageSquare, 
  ShieldCheck, 
  Upload, 
  TrendingUp, 
  AlertCircle,
  Users,
  Search,
  Bell,
  ChevronRight,
  Loader2,
  Phone
} from 'lucide-react';

// --- Types & Interfaces ---

interface User {
  id: string;
  whatsapp_phone: string;
  email: string;
  kyc_status: 'pending' | 'verified' | 'rejected';
}

interface CreditApplication {
  id: string;
  risk_score: number;
  agent_summary: string;
  status: 'analyzing' | 'completed' | 'manual_review' | 'rejected';
  created_at: string;
}

interface AgentActivity {
  id: string;
  agent: 'Financial Researcher' | 'Risk Analyst' | 'Compliance Officer';
  task: string;
  status: 'working' | 'idle' | 'completed';
}

// --- Sub-Components ---

const SidebarItem = ({ icon: Icon, label, active = false, onClick }: { 
  icon: any, label: string, active?: boolean, onClick: () => void 
}) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
      active 
        ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
        : 'text-slate-500 hover:bg-slate-50 hover:text-blue-600'
    }`}
  >
    <Icon size={20} />
    <span className="font-medium text-sm">{label}</span>
  </button>
);

const MetricCard = ({ title, value, icon: Icon, trend, color }: any) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
    <div className="flex justify-between items-start mb-4">
      <div className={`p-2 rounded-lg bg-${color}-50 text-${color}-600`}>
        <Icon size={22} />
      </div>
      {trend && (
        <span className={`text-xs font-bold px-2 py-1 rounded-full ${
          trend > 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
        }`}>
          {trend > 0 ? '+' : ''}{trend}%
        </span>
      )}
    </div>
    <h3 className="text-slate-500 text-sm font-medium">{title}</h3>
    <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
  </div>
);

const AgentStatusBadge = ({ status }: { status: AgentActivity['status'] }) => {
  const styles = {
    working: 'bg-amber-50 text-amber-600 border-amber-100 animate-pulse',
    idle: 'bg-slate-50 text-slate-400 border-slate-100',
    completed: 'bg-emerald-50 text-emerald-600 border-emerald-100'
  };
  return (
    <span className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider ${styles[status]}`}>
      {status === 'working' && <Loader2 size={10} className="animate-spin" />}
      <span>{status}</span>
    </span>
  );
};

// --- Main View Component ---

export default function KredentDashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<CreditApplication[]>([]);
  const [agents, setAgents] = useState<AgentActivity[]>([
    { id: '1', agent: 'Financial Researcher', task: 'Analyzing bank statements...', status: 'working' },
    { id: '2', agent: 'Risk Analyst', task: 'Calculating debt-to-income ratio', status: 'idle' },
    { id: '3', agent: 'Compliance Officer', task: 'KYC Verification', status: 'completed' }
  ]);

  // Mock data fetch - in production, this uses Server Actions or FastAPI endpoints
  useEffect(() => {
    const timer = setTimeout(() => {
      setApplications([
        { id: 'APP-8821', risk_score: 742, agent_summary: 'Strong credit history with consistent cash flow.', status: 'completed', created_at: '2023-10-24' },
        { id: 'APP-9012', risk_score: 510, agent_summary: 'High volatility in recent transactions. Needs manual review.', status: 'manual_review', created_at: '2023-10-25' }
      ]);
      setLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    // Logic for /api/v1/documents/upload
    console.log("Uploading documents to Kredent.ai ingestion engine...");
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex text-slate-900 font-sans">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col p-6 space-y-8">
        <div className="flex items-center space-x-2 px-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <ShieldCheck className="text-white" size={20} />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-800">Kredent.ai</span>
        </div>

        <nav className="flex-1 space-y-2">
          <SidebarItem 
            icon={LayoutDashboard} label="Dashboard" 
            active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarItem 
            icon={FileText} label="Credit Analysis" 
            active={activeTab === 'analysis'} onClick={() => setActiveTab('analysis')} 
          />
          <SidebarItem 
            icon={MessageSquare} label="AI Advisor" 
            active={activeTab === 'chat'} onClick={() => setActiveTab('chat')} 
          />
          <SidebarItem 
            icon={Users} label="Account" 
            active={activeTab === 'account'} onClick={() => setActiveTab('account')} 
          />
        </nav>

        <div className="bg-slate-900 rounded-2xl p-5 text-white relative overflow-hidden">
          <div className="relative z-10">
            <p className="text-xs text-slate-400 font-medium mb-1">WhatsApp Alerts</p>
            <p className="text-sm font-semibold mb-3">Enabled on +1 (555) 0123</p>
            <div className="flex items-center text-[10px] bg-white/10 w-fit px-2 py-1 rounded-md text-emerald-400">
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full mr-2 animate-pulse" />
              Connected to Interakt
            </div>
          </div>
          <Phone className="absolute -right-4 -bottom-4 text-white/5 w-24 h-24" />
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-white border-bottom border-slate-200 px-8 flex items-center justify-between">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search applications or files..."
              className="w-full bg-slate-100 border-none rounded-xl py-2.5 pl-10 pr-4 text-sm focus:ring-2 focus:ring-blue-500 transition-all"
            />
          </div>
          <div className="flex items-center space-x-4">
            <button className="p-2.5 text-slate-500 hover:bg-slate-100 rounded-full transition-colors relative">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white" />
            </button>
            <div className="h-10 w-10 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-xl shadow-md border-2 border-white flex items-center justify-center text-white font-bold">
              JD
            </div>
          </div>
        </header>

        {/* Scrollable Dashboard View */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          <section>
            <div className="flex justify-between items-end mb-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Financial Snapshot</h1>
                <p className="text-slate-500">Real-time credit assessment powered by CrewAI</p>
              </div>
              <button className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm flex items-center space-x-2 transition-all shadow-lg shadow-blue-100">
                <Upload size={18} />
                <span>New Assessment</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <MetricCard title="Avg Risk Score" value="684" icon={TrendingUp} trend={12} color="blue" />
              <MetricCard title="Active Queries" value={agents.filter(a => a.status === 'working').length} icon={Loader2} color="amber" />
              <MetricCard title="Documents Parsed" value="124" icon={FileText} trend={5} color="emerald" />
              <MetricCard title="KYC Status" value="Verified" icon={ShieldCheck} color="indigo" />
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Applications Table */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-50 flex justify-between items-center">
                <h2 className="font-bold text-slate-800">Recent Applications</h2>
                <button className="text-blue-600 text-sm font-semibold hover:underline">View All</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 text-slate-400 text-[11px] uppercase tracking-wider font-bold">
                    <tr>
                      <th className="px-6 py-4 text-left">Application ID</th>
                      <th className="px-6 py-4 text-left">Risk Score</th>
                      <th className="px-6 py-4 text-left">Status</th>
                      <th className="px-6 py-4 text-left">Date</th>
                      <th className="px-6 py-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {loading ? (
                      <tr>
                        <td colSpan={5} className="p-12 text-center text-slate-400">
                          <Loader2 size={24} className="animate-spin mx-auto mb-2" />
                          Loading financial data...
                        </td>
                      </tr>
                    ) : applications.map((app) => (
                      <tr key={app.id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-6 py-4 font-bold text-sm text-slate-700">{app.id}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            <div className="w-12 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${app.risk_score > 700 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                                style={{ width: `${(app.risk_score / 850) * 100}%` }}
                              />
                            </div>
                            <span className="text-sm font-medium">{app.risk_score}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`text-[11px] px-2 py-1 rounded-md font-bold uppercase ${
                            app.status === 'completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                          }`}>
                            {app.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-500">{app.created_at}</td>
                        <td className="px-6 py-4 text-right">
                          <button className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
                            <ChevronRight size={20} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Agent Workforce Monitor */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col">
              <div className="p-6 border-b border-slate-50">
                <div className="flex items-center justify-between mb-1">
                  <h2 className="font-bold text-slate-800">Agent Workforce</h2>
                  <div className="flex -space-x-2">
                    <div className="w-6 h-6 rounded-full border-2 border-white bg-blue-100 text-[8px] flex items-center justify-center font-bold">FR</div>
                    <div className="w-6 h-6 rounded-full border-2 border-white bg-emerald-100 text-[8px] flex items-center justify-center font-bold">RA</div>
                    <div className="w-6 h-6 rounded-full border-2 border-white bg-purple-100 text-[8px] flex items-center justify-center font-bold">CO</div>
                  </div>
                </div>
                <p className="text-xs text-slate-400 font-medium italic">Powered by LangGraph Orchestration</p>
              </div>
              <div className="p-6 space-y-6 flex-1">
                {agents.map((agent) => (
                  <div key={agent.id} className="relative pl-6 border-l-2 border-slate-100 pb-1 last:pb-0">
                    <div className={`absolute -left-[9px] top-0 w-4 h-4 rounded-full border-4 border-white shadow-sm ${
                      agent.status === 'working' ? 'bg-amber-400' : agent.status === 'completed' ? 'bg-emerald-400' : 'bg-slate-300'
                    }`} />
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="text-sm font-bold text-slate-700">{agent.agent}</h4>
                      <AgentStatusBadge status={agent.status} />
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">{agent.task}</p>
                  </div>
                ))}
              </div>
              <div className="p-4 bg-slate-50 m-4 rounded-xl border border-slate-100">
                <div className="flex items-center space-x-3 text-blue-600">
                  <AlertCircle size={16} />
                  <span className="text-xs font-semibold uppercase tracking-wider">System Insights</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  Multi-agent collaboration has increased decision accuracy by 22% this month.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Floating Chat Trigger (LangGraph Stream) */}
        <button className="absolute bottom-8 right-8 w-14 h-14 bg-blue-600 text-white rounded-2xl shadow-2xl shadow-blue-400 flex items-center justify-center hover:scale-110 active:scale-95 transition-all group">
          <MessageSquare className="group-hover:rotate-12 transition-transform" />
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 rounded-full border-2 border-white text-[8px] font-bold flex items-center justify-center">
            1
          </div>
        </button>
      </main>

      {/* Hidden file input for document processing */}
      <input 
        type="file" 
        id="file-upload" 
        className="hidden" 
        multiple 
        accept=".pdf,.png,.jpg,.jpeg"
        onChange={handleFileUpload}
      />
    </div>
  );
}