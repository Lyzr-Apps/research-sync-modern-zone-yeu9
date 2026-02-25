'use client'

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { callAIAgent, type AIAgentResponse } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { FiSearch, FiTrendingUp, FiBarChart2, FiArrowUp, FiArrowDown, FiMinus, FiClock, FiAlertCircle, FiCheckCircle, FiChevronDown, FiChevronRight, FiHome, FiFilter, FiActivity, FiMenu, FiX, FiLoader, FiMessageSquare, FiHash, FiTarget, FiLayers, FiStar, FiClipboard, FiZap, FiPieChart, FiArrowRight, FiBookOpen, FiList, FiCalendar, FiRefreshCw } from 'react-icons/fi'
import { AiOutlineTeam } from 'react-icons/ai'
import { VscGithub } from 'react-icons/vsc'
import { HiOutlineMail } from 'react-icons/hi'

// ============================================================================
// CONSTANTS
// ============================================================================

const RESEARCH_COORDINATOR_ID = '699e8c44a70fc86b20305123'
const TREND_REPORT_AGENT_ID = '699e8c44ac8d6040f5d0a5a2'

const AGENTS = [
  { id: RESEARCH_COORDINATOR_ID, name: 'Research Coordinator', desc: 'Orchestrates feedback sub-agents', icon: FiLayers },
  { id: TREND_REPORT_AGENT_ID, name: 'Trend Report Agent', desc: 'Generates trend reports', icon: FiTrendingUp },
  { id: '699e8c1cc9b34476ada16777', name: 'Teams Feedback Agent', desc: 'Fetches Teams feedback', icon: AiOutlineTeam },
  { id: '699e8c1d53fa728c3a0c179e', name: 'Gmail Feedback Agent', desc: 'Analyzes Gmail feedback', icon: HiOutlineMail },
  { id: '699e8c1da3d2e42e6173b3f3', name: 'GitHub Feedback Agent', desc: 'Pulls GitHub issues', icon: VscGithub },
]

// ============================================================================
// TYPES
// ============================================================================

interface KeyTheme {
  theme: string
  count: number
  sentiment: string
  sources: string[]
}

interface PriorityRecommendation {
  recommendation: string
  evidence: string
  priority_level: string
  affected_channels: string[]
}

interface SentimentBreakdown {
  positive: number
  neutral: number
  negative: number
}

interface ChannelSummary {
  channel: string
  item_count: number
  top_themes: string[]
  sentiment: string
}

interface UnifiedAnalysis {
  total_feedback_count: number
  channels_analyzed: string[]
  date_range: string
  overall_sentiment: string
  key_themes: KeyTheme[]
  priority_recommendations: PriorityRecommendation[]
  sentiment_breakdown: SentimentBreakdown
}

interface AnalysisResult {
  unified_analysis: UnifiedAnalysis
  channel_summaries: ChannelSummary[]
  executive_summary: string
}

interface TrendItem {
  trend_name: string
  direction: string
  strength: string
  description: string
  supporting_evidence: string[]
  recommended_action: string
}

interface SentimentTrends {
  overall_direction: string
  positive_drivers: string[]
  negative_drivers: string[]
  notable_shifts: string[]
}

interface RoadmapRecommendation {
  feature: string
  justification: string
  priority: string
  user_impact: string
}

interface KeyMetrics {
  total_feedback_analyzed: number
  unique_themes_identified: number
  avg_sentiment_score: string
  top_requested_feature: string
}

interface TrendReportResult {
  report_title: string
  generated_at: string
  executive_summary: string
  trend_analysis: TrendItem[]
  sentiment_trends: SentimentTrends
  roadmap_recommendations: RoadmapRecommendation[]
  key_metrics: KeyMetrics
}

interface HistoryEntry {
  id: string
  type: 'analysis' | 'trend'
  query: string
  timestamp: string
  data: AnalysisResult | TrendReportResult | null
}

type ViewType = 'dashboard' | 'analyze' | 'trends' | 'history'

// ============================================================================
// SAMPLE DATA
// ============================================================================

const SAMPLE_ANALYSIS: AnalysisResult = {
  unified_analysis: {
    total_feedback_count: 142,
    channels_analyzed: ['Microsoft Teams', 'Gmail', 'GitHub'],
    date_range: 'Feb 1 - Feb 25, 2026',
    overall_sentiment: 'Mixed',
    key_themes: [
      { theme: 'Dashboard Performance', count: 38, sentiment: 'negative', sources: ['Teams', 'GitHub'] },
      { theme: 'Dark Mode Request', count: 27, sentiment: 'positive', sources: ['Gmail', 'GitHub'] },
      { theme: 'API Rate Limiting', count: 22, sentiment: 'negative', sources: ['GitHub'] },
      { theme: 'Onboarding Experience', count: 19, sentiment: 'neutral', sources: ['Gmail', 'Teams'] },
      { theme: 'Mobile Responsiveness', count: 15, sentiment: 'positive', sources: ['Teams', 'Gmail'] },
      { theme: 'Export Functionality', count: 12, sentiment: 'neutral', sources: ['GitHub', 'Teams'] },
    ],
    priority_recommendations: [
      { recommendation: 'Optimize dashboard loading performance by implementing lazy loading and caching strategies', evidence: '38 feedback items cite slow loading as primary pain point', priority_level: 'high', affected_channels: ['Teams', 'GitHub'] },
      { recommendation: 'Implement dark mode support across all application views', evidence: '27 requests spanning multiple channels indicate strong user demand', priority_level: 'medium', affected_channels: ['Gmail', 'GitHub'] },
      { recommendation: 'Review and increase API rate limits for batch operations', evidence: '22 GitHub issues report data loss during batch operations', priority_level: 'high', affected_channels: ['GitHub'] },
      { recommendation: 'Revamp onboarding flow with interactive tutorials', evidence: 'New users consistently report confusion during initial setup', priority_level: 'medium', affected_channels: ['Gmail', 'Teams'] },
    ],
    sentiment_breakdown: { positive: 35, neutral: 28, negative: 37 },
  },
  channel_summaries: [
    { channel: 'Microsoft Teams', item_count: 52, top_themes: ['Dashboard Performance', 'Onboarding', 'Mobile'], sentiment: 'Mixed' },
    { channel: 'Gmail', item_count: 41, top_themes: ['Dark Mode', 'Onboarding', 'Mobile Responsiveness'], sentiment: 'Neutral' },
    { channel: 'GitHub', item_count: 49, top_themes: ['API Rate Limiting', 'Dark Mode', 'Export'], sentiment: 'Negative' },
  ],
  executive_summary: 'Analysis of 142 feedback items across Teams, Gmail, and GitHub reveals performance and reliability as top user concerns. Dashboard loading speed (38 mentions) and API rate limiting issues (22 mentions) are the most critical pain points. Dark mode support is the most requested new feature (27 mentions). Sentiment is predominantly mixed, with GitHub showing the most negative sentiment due to technical issues. Immediate action recommended on performance optimization and API reliability improvements.',
}

const SAMPLE_TREND: TrendReportResult = {
  report_title: 'User Feedback Trend Report - Q1 2026',
  generated_at: '2026-02-25T10:30:00Z',
  executive_summary: 'Feedback volume has increased 23% over the past month, driven primarily by GitHub issue submissions. Performance-related concerns continue to dominate, but positive sentiment around new mobile features is growing. The trend toward requesting developer-centric features (API improvements, CLI tools) suggests an increasingly technical user base.',
  trend_analysis: [
    { trend_name: 'Performance Optimization Demand', direction: 'increasing', strength: 'strong', description: 'Sustained increase in performance-related feedback across all channels. Users expect sub-second load times.', supporting_evidence: ['38 dashboard performance complaints', '22 API rate limiting issues', 'Average response time complaints up 15%'], recommended_action: 'Prioritize performance sprint in next development cycle' },
    { trend_name: 'Dark Mode Adoption Wave', direction: 'increasing', strength: 'moderate', description: 'Growing demand for dark mode, correlating with industry-wide adoption trends.', supporting_evidence: ['27 direct feature requests', 'Mentioned in 3 customer interviews', 'Competitor launched dark mode last month'], recommended_action: 'Schedule dark mode implementation for Q2' },
    { trend_name: 'Mobile Usage Growth', direction: 'increasing', strength: 'moderate', description: 'More users accessing the platform via mobile, driving responsive design requests.', supporting_evidence: ['15 mobile-related feedback items', 'Mobile traffic up 30%', 'Touch-friendly interface requests'], recommended_action: 'Invest in mobile-first design for key workflows' },
    { trend_name: 'Documentation Satisfaction', direction: 'stable', strength: 'weak', description: 'Documentation feedback has plateaued, with no significant increase in complaints or praise.', supporting_evidence: ['Documentation mentioned in 5 feedback items', 'No change from previous period'], recommended_action: 'Maintain current documentation quality' },
  ],
  sentiment_trends: {
    overall_direction: 'Slightly declining',
    positive_drivers: ['New mobile features well received', 'Improved search functionality praised', 'Customer support responsiveness noted'],
    negative_drivers: ['Dashboard performance issues persist', 'API reliability concerns growing', 'Onboarding complexity for new users'],
    notable_shifts: ['GitHub sentiment shifted from neutral to negative', 'Teams sentiment improving with recent updates', 'Email feedback becoming more constructive'],
  },
  roadmap_recommendations: [
    { feature: 'Performance Optimization Suite', justification: 'Addresses the highest volume of negative feedback across all channels', priority: 'Critical', user_impact: 'Affects 67% of active users reporting slowdowns' },
    { feature: 'Dark Mode', justification: 'Most requested feature with cross-channel demand', priority: 'High', user_impact: 'Estimated 40% adoption based on similar feature rollouts' },
    { feature: 'API Rate Limit Increase', justification: 'Preventing data loss in batch operations for power users', priority: 'High', user_impact: 'Critical for enterprise and developer users' },
    { feature: 'Interactive Onboarding', justification: 'Reducing time-to-value for new users', priority: 'Medium', user_impact: 'Expected to reduce churn by 15% for new signups' },
  ],
  key_metrics: {
    total_feedback_analyzed: 142,
    unique_themes_identified: 12,
    avg_sentiment_score: '5.8/10',
    top_requested_feature: 'Dark Mode Support',
  },
}

// ============================================================================
// HELPERS
// ============================================================================

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getSentimentColor(sentiment: string): string {
  const s = (sentiment ?? '').toLowerCase()
  if (s.includes('positive') || s.includes('good') || s.includes('improving')) return 'text-emerald-600'
  if (s.includes('negative') || s.includes('bad') || s.includes('declining')) return 'text-red-500'
  return 'text-amber-500'
}

function getSentimentBg(sentiment: string): string {
  const s = (sentiment ?? '').toLowerCase()
  if (s.includes('positive') || s.includes('good')) return 'bg-emerald-50 border-emerald-200'
  if (s.includes('negative') || s.includes('bad')) return 'bg-red-50 border-red-200'
  return 'bg-amber-50 border-amber-200'
}

function getPriorityBadge(level: string) {
  const p = (level ?? '').toLowerCase()
  if (p.includes('high') || p.includes('critical')) return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200"><FiAlertCircle className="mr-1 w-3 h-3" />{level}</span>
  if (p.includes('medium') || p.includes('moderate')) return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200"><FiMinus className="mr-1 w-3 h-3" />{level}</span>
  return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200"><FiCheckCircle className="mr-1 w-3 h-3" />{level}</span>
}

function getDirectionIcon(direction: string) {
  const d = (direction ?? '').toLowerCase()
  if (d.includes('increas') || d.includes('up') || d.includes('growing')) return <FiArrowUp className="w-4 h-4 text-emerald-500" />
  if (d.includes('decreas') || d.includes('down') || d.includes('declining')) return <FiArrowDown className="w-4 h-4 text-red-500" />
  return <FiMinus className="w-4 h-4 text-gray-400" />
}

function getChannelIcon(channel: string) {
  const c = (channel ?? '').toLowerCase()
  if (c.includes('team')) return <AiOutlineTeam className="w-5 h-5 text-indigo-500" />
  if (c.includes('gmail') || c.includes('mail') || c.includes('email')) return <HiOutlineMail className="w-5 h-5 text-red-500" />
  if (c.includes('github') || c.includes('git')) return <VscGithub className="w-5 h-5 text-gray-700" />
  return <FiMessageSquare className="w-5 h-5 text-gray-500" />
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 9) + Date.now().toString(36)
}

function parseAgentResponse(parsed: unknown): unknown {
  if (typeof parsed === 'string') {
    try {
      return parseLLMJson(parsed)
    } catch {
      return parsed
    }
  }
  return parsed
}

// ============================================================================
// ERROR BOUNDARY
// ============================================================================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

function Sidebar({ currentView, setCurrentView, sidebarOpen, setSidebarOpen }: {
  currentView: ViewType
  setCurrentView: (v: ViewType) => void
  sidebarOpen: boolean
  setSidebarOpen: (v: boolean) => void
}) {
  const navItems: { view: ViewType; label: string; icon: React.ReactNode }[] = [
    { view: 'dashboard', label: 'Dashboard', icon: <FiHome className="w-5 h-5" /> },
    { view: 'analyze', label: 'Analyze Feedback', icon: <FiSearch className="w-5 h-5" /> },
    { view: 'trends', label: 'Trend Reports', icon: <FiTrendingUp className="w-5 h-5" /> },
    { view: 'history', label: 'History', icon: <FiClock className="w-5 h-5" /> },
  ]

  return (
    <>
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      <aside className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-slate-900 text-white flex flex-col transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-700/60">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center">
            <FiSearch className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight leading-tight">User Research</h1>
            <p className="text-[11px] text-slate-400 leading-tight">Assistant</p>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
            <FiX className="w-5 h-5 text-slate-400" />
          </button>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(item => (
            <button
              key={item.view}
              onClick={() => { setCurrentView(item.view); setSidebarOpen(false) }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${currentView === item.view ? 'bg-indigo-600/90 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-700/60">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-2 font-semibold">Powered by</div>
          <div className="space-y-1.5">
            {AGENTS.map(a => (
              <div key={a.id} className="flex items-center gap-2 text-[11px] text-slate-400">
                <a.icon className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                <span className="truncate">{a.name}</span>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </>
  )
}

function MetricCard({ label, value, icon, color }: { label: string; value: string | number; icon: React.ReactNode; color?: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
          <p className={`text-2xl font-bold mt-1 ${color ?? 'text-gray-900'}`}>{value}</p>
        </div>
        <div className="p-2 rounded-lg bg-gray-50">{icon}</div>
      </div>
    </div>
  )
}

function LoadingSpinner({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="relative">
        <div className="w-16 h-16 rounded-full border-4 border-gray-200 border-t-indigo-600 animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <FiActivity className="w-6 h-6 text-indigo-600 animate-pulse" />
        </div>
      </div>
      <p className="mt-6 text-sm font-medium text-gray-600">{message}</p>
      <p className="mt-1 text-xs text-gray-400">This may take a moment...</p>
    </div>
  )
}

function ExpandableSection({ title, icon, children, defaultOpen }: { title: string; icon: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen ?? false)
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-gray-50 transition-colors">
        {icon}
        <span className="font-semibold text-sm text-gray-800 flex-1">{title}</span>
        {open ? <FiChevronDown className="w-4 h-4 text-gray-400" /> : <FiChevronRight className="w-4 h-4 text-gray-400" />}
      </button>
      {open && <div className="px-5 pb-5 border-t border-gray-100">{children}</div>}
    </div>
  )
}

function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Agent Status</h3>
      <div className="space-y-2">
        {AGENTS.map(a => {
          const isActive = activeAgentId === a.id
          return (
            <div key={a.id} className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${isActive ? 'bg-indigo-50 border border-indigo-200' : 'bg-gray-50 border border-transparent'}`}>
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isActive ? 'bg-indigo-500 animate-pulse' : 'bg-gray-300'}`} />
              <a.icon className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-indigo-600' : 'text-gray-400'}`} />
              <span className={`font-medium truncate ${isActive ? 'text-indigo-700' : 'text-gray-600'}`}>{a.name}</span>
              {isActive && <span className="ml-auto text-[10px] text-indigo-500 font-semibold whitespace-nowrap">ACTIVE</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ============================================================================
// ANALYSIS RESULTS DISPLAY
// ============================================================================

function AnalysisResultsView({ data }: { data: AnalysisResult }) {
  const ua = data?.unified_analysis
  const sb = ua?.sentiment_breakdown
  const total = (sb?.positive ?? 0) + (sb?.neutral ?? 0) + (sb?.negative ?? 0)
  const pctPositive = total > 0 ? Math.round(((sb?.positive ?? 0) / total) * 100) : 0
  const pctNeutral = total > 0 ? Math.round(((sb?.neutral ?? 0) / total) * 100) : 0
  const pctNegative = total > 0 ? Math.round(((sb?.negative ?? 0) / total) * 100) : 0

  return (
    <div className="space-y-6">
      {/* Executive Summary */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-3">
          <FiBookOpen className="w-5 h-5 text-indigo-600" />
          <h3 className="text-base font-bold text-gray-800">Executive Summary</h3>
        </div>
        <div className="text-gray-600 leading-relaxed">{renderMarkdown(data?.executive_summary ?? '')}</div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Total Feedback" value={ua?.total_feedback_count ?? 0} icon={<FiHash className="w-5 h-5 text-indigo-500" />} />
        <MetricCard label="Channels Analyzed" value={Array.isArray(ua?.channels_analyzed) ? ua.channels_analyzed.length : 0} icon={<FiLayers className="w-5 h-5 text-blue-500" />} />
        <MetricCard label="Overall Sentiment" value={ua?.overall_sentiment ?? 'N/A'} icon={<FiActivity className="w-5 h-5 text-amber-500" />} color={getSentimentColor(ua?.overall_sentiment ?? '')} />
        <MetricCard label="Key Themes" value={Array.isArray(ua?.key_themes) ? ua.key_themes.length : 0} icon={<FiTarget className="w-5 h-5 text-purple-500" />} />
      </div>

      {/* Date range & channels */}
      {(ua?.date_range || (Array.isArray(ua?.channels_analyzed) && ua.channels_analyzed.length > 0)) && (
        <div className="flex flex-wrap gap-3">
          {ua?.date_range && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-600 text-xs rounded-full font-medium">
              <FiCalendar className="w-3.5 h-3.5" /> {ua.date_range}
            </span>
          )}
          {Array.isArray(ua?.channels_analyzed) && ua.channels_analyzed.map((ch, i) => (
            <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 text-xs rounded-full font-medium">
              {getChannelIcon(ch)} {ch}
            </span>
          ))}
        </div>
      )}

      {/* Sentiment Breakdown */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <FiPieChart className="w-5 h-5 text-indigo-600" />
          <h3 className="text-base font-bold text-gray-800">Sentiment Breakdown</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 text-center">
            <FiCheckCircle className="w-6 h-6 text-emerald-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-emerald-600">{pctPositive}%</p>
            <p className="text-xs text-emerald-700 font-medium">Positive ({sb?.positive ?? 0})</p>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center">
            <FiMinus className="w-6 h-6 text-amber-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-amber-600">{pctNeutral}%</p>
            <p className="text-xs text-amber-700 font-medium">Neutral ({sb?.neutral ?? 0})</p>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
            <FiAlertCircle className="w-6 h-6 text-red-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-red-600">{pctNegative}%</p>
            <p className="text-xs text-red-700 font-medium">Negative ({sb?.negative ?? 0})</p>
          </div>
        </div>
        {total > 0 && (
          <div className="mt-4 h-3 bg-gray-100 rounded-full overflow-hidden flex">
            <div className="bg-emerald-400 h-full transition-all" style={{ width: `${pctPositive}%` }} />
            <div className="bg-amber-400 h-full transition-all" style={{ width: `${pctNeutral}%` }} />
            <div className="bg-red-400 h-full transition-all" style={{ width: `${pctNegative}%` }} />
          </div>
        )}
      </div>

      {/* Key Themes */}
      {Array.isArray(ua?.key_themes) && ua.key_themes.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <FiTarget className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-gray-800">Key Themes</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-500 uppercase">Theme</th>
                  <th className="text-center py-2.5 px-3 text-xs font-semibold text-gray-500 uppercase">Count</th>
                  <th className="text-center py-2.5 px-3 text-xs font-semibold text-gray-500 uppercase">Sentiment</th>
                  <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-500 uppercase">Sources</th>
                </tr>
              </thead>
              <tbody>
                {ua.key_themes.map((t, i) => (
                  <tr key={i} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-3 font-medium text-gray-800">{t?.theme ?? ''}</td>
                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs">{t?.count ?? 0}</span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${getSentimentBg(t?.sentiment ?? '')}`}>
                        {t?.sentiment ?? 'N/A'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1">
                        {Array.isArray(t?.sources) && t.sources.map((s, j) => (
                          <span key={j} className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-600 text-[11px] rounded font-medium">
                            {getChannelIcon(s)} {s}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Channel Summaries */}
      {Array.isArray(data?.channel_summaries) && data.channel_summaries.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-bold text-gray-800 flex items-center gap-2"><FiLayers className="w-5 h-5 text-indigo-600" /> Channel Summaries</h3>
          {data.channel_summaries.map((cs, i) => (
            <ExpandableSection
              key={i}
              title={`${cs?.channel ?? 'Unknown Channel'} (${cs?.item_count ?? 0} items)`}
              icon={getChannelIcon(cs?.channel ?? '')}
              defaultOpen={i === 0}
            >
              <div className="mt-3 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-gray-500 uppercase">Sentiment:</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getSentimentBg(cs?.sentiment ?? '')}`}>{cs?.sentiment ?? 'N/A'}</span>
                </div>
                {Array.isArray(cs?.top_themes) && cs.top_themes.length > 0 && (
                  <div>
                    <span className="text-xs font-semibold text-gray-500 uppercase block mb-1.5">Top Themes:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {cs.top_themes.map((th, j) => (
                        <span key={j} className="px-2.5 py-1 bg-indigo-50 text-indigo-700 text-xs rounded-lg font-medium">{th}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </ExpandableSection>
          ))}
        </div>
      )}

      {/* Priority Recommendations */}
      {Array.isArray(ua?.priority_recommendations) && ua.priority_recommendations.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <FiStar className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-gray-800">Priority Recommendations</h3>
          </div>
          <div className="space-y-4">
            {ua.priority_recommendations.map((rec, i) => (
              <div key={i} className="border border-gray-100 rounded-lg p-4 hover:shadow-sm transition-shadow">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex-shrink-0">{getPriorityBadge(rec?.priority_level ?? 'low')}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800">{rec?.recommendation ?? ''}</p>
                    {rec?.evidence && <p className="text-xs text-gray-500 mt-1.5 leading-relaxed"><span className="font-semibold">Evidence:</span> {rec.evidence}</p>}
                    {Array.isArray(rec?.affected_channels) && rec.affected_channels.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {rec.affected_channels.map((ch, j) => (
                          <span key={j} className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-600 text-[11px] rounded font-medium">{ch}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// TREND REPORT RESULTS DISPLAY
// ============================================================================

function TrendReportView({ data }: { data: TrendReportResult }) {
  const km = data?.key_metrics

  return (
    <div className="space-y-6">
      {/* Report Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl p-6 text-white shadow-lg">
        <h2 className="text-xl font-bold">{data?.report_title ?? 'Trend Report'}</h2>
        {data?.generated_at && (
          <p className="text-indigo-200 text-xs mt-1 flex items-center gap-1"><FiClock className="w-3 h-3" /> Generated: {data.generated_at}</p>
        )}
      </div>

      {/* Executive Summary */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-3">
          <FiBookOpen className="w-5 h-5 text-indigo-600" />
          <h3 className="text-base font-bold text-gray-800">Executive Summary</h3>
        </div>
        <div className="text-gray-600 leading-relaxed">{renderMarkdown(data?.executive_summary ?? '')}</div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Feedback Analyzed" value={km?.total_feedback_analyzed ?? 0} icon={<FiHash className="w-5 h-5 text-indigo-500" />} />
        <MetricCard label="Unique Themes" value={km?.unique_themes_identified ?? 0} icon={<FiTarget className="w-5 h-5 text-purple-500" />} />
        <MetricCard label="Avg Sentiment" value={km?.avg_sentiment_score ?? 'N/A'} icon={<FiActivity className="w-5 h-5 text-amber-500" />} />
        <MetricCard label="Top Request" value={km?.top_requested_feature ?? 'N/A'} icon={<FiStar className="w-5 h-5 text-emerald-500" />} />
      </div>

      {/* Trend Analysis */}
      {Array.isArray(data?.trend_analysis) && data.trend_analysis.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <FiTrendingUp className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-gray-800">Trend Analysis</h3>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {data.trend_analysis.map((t, i) => (
              <div key={i} className="border border-gray-100 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {getDirectionIcon(t?.direction ?? '')}
                    <h4 className="font-semibold text-sm text-gray-800">{t?.trend_name ?? ''}</h4>
                  </div>
                  {t?.strength && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${(t.strength ?? '').toLowerCase().includes('strong') ? 'bg-indigo-100 text-indigo-700' : (t.strength ?? '').toLowerCase().includes('moderate') ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                      {t.strength}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-600 mb-3 leading-relaxed">{t?.description ?? ''}</p>
                {Array.isArray(t?.supporting_evidence) && t.supporting_evidence.length > 0 && (
                  <div className="mb-3">
                    <p className="text-[10px] font-semibold text-gray-500 uppercase mb-1">Evidence</p>
                    <ul className="space-y-0.5">
                      {t.supporting_evidence.map((ev, j) => (
                        <li key={j} className="text-xs text-gray-500 flex items-start gap-1.5"><span className="w-1 h-1 rounded-full bg-gray-400 mt-1.5 flex-shrink-0" />{ev}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {t?.recommended_action && (
                  <div className="bg-indigo-50 rounded-md p-2.5">
                    <p className="text-[10px] font-semibold text-indigo-600 uppercase mb-0.5">Recommended Action</p>
                    <p className="text-xs text-indigo-800">{t.recommended_action}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sentiment Trends */}
      {data?.sentiment_trends && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <FiBarChart2 className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-gray-800">Sentiment Trends</h3>
          </div>
          {data.sentiment_trends?.overall_direction && (
            <div className="flex items-center gap-2 mb-4 p-3 bg-gray-50 rounded-lg">
              {getDirectionIcon(data.sentiment_trends.overall_direction)}
              <span className="text-sm font-medium text-gray-700">Overall Direction: <strong className={getSentimentColor(data.sentiment_trends.overall_direction)}>{data.sentiment_trends.overall_direction}</strong></span>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-4">
              <h4 className="text-xs font-semibold text-emerald-700 uppercase mb-2 flex items-center gap-1"><FiArrowUp className="w-3 h-3" /> Positive Drivers</h4>
              <ul className="space-y-1.5">
                {Array.isArray(data.sentiment_trends?.positive_drivers) && data.sentiment_trends.positive_drivers.map((d, i) => (
                  <li key={i} className="text-xs text-emerald-800 flex items-start gap-1.5"><FiCheckCircle className="w-3 h-3 mt-0.5 flex-shrink-0 text-emerald-500" />{d}</li>
                ))}
              </ul>
            </div>
            <div className="bg-red-50 border border-red-100 rounded-lg p-4">
              <h4 className="text-xs font-semibold text-red-700 uppercase mb-2 flex items-center gap-1"><FiArrowDown className="w-3 h-3" /> Negative Drivers</h4>
              <ul className="space-y-1.5">
                {Array.isArray(data.sentiment_trends?.negative_drivers) && data.sentiment_trends.negative_drivers.map((d, i) => (
                  <li key={i} className="text-xs text-red-800 flex items-start gap-1.5"><FiAlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0 text-red-500" />{d}</li>
                ))}
              </ul>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
              <h4 className="text-xs font-semibold text-blue-700 uppercase mb-2 flex items-center gap-1"><FiActivity className="w-3 h-3" /> Notable Shifts</h4>
              <ul className="space-y-1.5">
                {Array.isArray(data.sentiment_trends?.notable_shifts) && data.sentiment_trends.notable_shifts.map((s, i) => (
                  <li key={i} className="text-xs text-blue-800 flex items-start gap-1.5"><FiArrowRight className="w-3 h-3 mt-0.5 flex-shrink-0 text-blue-500" />{s}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Roadmap Recommendations */}
      {Array.isArray(data?.roadmap_recommendations) && data.roadmap_recommendations.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <FiClipboard className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-gray-800">Roadmap Recommendations</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-500 uppercase">Feature</th>
                  <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-500 uppercase">Justification</th>
                  <th className="text-center py-2.5 px-3 text-xs font-semibold text-gray-500 uppercase">Priority</th>
                  <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-500 uppercase">User Impact</th>
                </tr>
              </thead>
              <tbody>
                {data.roadmap_recommendations.map((rec, i) => (
                  <tr key={i} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-3 font-medium text-gray-800">{rec?.feature ?? ''}</td>
                    <td className="py-3 px-3 text-gray-600 text-xs">{rec?.justification ?? ''}</td>
                    <td className="py-3 px-3 text-center">{getPriorityBadge(rec?.priority ?? '')}</td>
                    <td className="py-3 px-3 text-gray-600 text-xs">{rec?.user_impact ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// MAIN PAGE
// ============================================================================

export default function Page() {
  // View state
  const [currentView, setCurrentView] = useState<ViewType>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showSampleData, setShowSampleData] = useState(false)

  // Analysis state
  const [analysisQuery, setAnalysisQuery] = useState('')
  const [analysisDateFrom, setAnalysisDateFrom] = useState('')
  const [analysisDateTo, setAnalysisDateTo] = useState('')
  const [analysisKeywords, setAnalysisKeywords] = useState('')
  const [channelTeams, setChannelTeams] = useState(true)
  const [channelGmail, setChannelGmail] = useState(true)
  const [channelGithub, setChannelGithub] = useState(true)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [analysisError, setAnalysisError] = useState<string | null>(null)

  // Trend state
  const [trendContext, setTrendContext] = useState('')
  const [trendLoading, setTrendLoading] = useState(false)
  const [trendResult, setTrendResult] = useState<TrendReportResult | null>(null)
  const [trendError, setTrendError] = useState<string | null>(null)

  // Active agent tracking
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // History
  const [history, setHistory] = useState<HistoryEntry[]>([])

  // Effective data based on sample toggle
  const effectiveAnalysis = showSampleData ? SAMPLE_ANALYSIS : analysisResult
  const effectiveTrend = showSampleData ? SAMPLE_TREND : trendResult

  // ---- Handlers ----

  const handleAnalyze = useCallback(async () => {
    if (!analysisQuery.trim()) return
    setAnalysisLoading(true)
    setAnalysisError(null)
    setAnalysisResult(null)
    setActiveAgentId(RESEARCH_COORDINATOR_ID)

    const channels: string[] = []
    if (channelTeams) channels.push('Microsoft Teams')
    if (channelGmail) channels.push('Gmail')
    if (channelGithub) channels.push('GitHub')

    let message = analysisQuery.trim()
    if (channels.length > 0 && channels.length < 3) {
      message += `\n\nChannels to analyze: ${channels.join(', ')}`
    }
    if (analysisDateFrom || analysisDateTo) {
      message += `\n\nDate range: ${analysisDateFrom || 'start'} to ${analysisDateTo || 'now'}`
    }
    if (analysisKeywords.trim()) {
      message += `\n\nKeywords to focus on: ${analysisKeywords.trim()}`
    }

    try {
      const result = await callAIAgent(message, RESEARCH_COORDINATOR_ID)
      if (result.success) {
        const parsed = parseAgentResponse(result?.response?.result)
        const data = (parsed ?? {}) as AnalysisResult
        setAnalysisResult(data)
        setHistory(prev => [{
          id: generateId(),
          type: 'analysis',
          query: analysisQuery.trim(),
          timestamp: new Date().toISOString(),
          data,
        }, ...prev])
      } else {
        setAnalysisError(result?.error ?? result?.response?.message ?? 'Failed to analyze feedback. Please try again.')
      }
    } catch (err) {
      setAnalysisError('An unexpected error occurred. Please try again.')
    } finally {
      setAnalysisLoading(false)
      setActiveAgentId(null)
    }
  }, [analysisQuery, analysisDateFrom, analysisDateTo, analysisKeywords, channelTeams, channelGmail, channelGithub])

  const handleGenerateTrend = useCallback(async () => {
    setTrendLoading(true)
    setTrendError(null)
    setTrendResult(null)
    setActiveAgentId(TREND_REPORT_AGENT_ID)

    let message = trendContext.trim() || 'Generate a comprehensive trend report from recent user feedback data.'
    if (analysisResult?.executive_summary) {
      message += `\n\nContext from recent analysis:\n${analysisResult.executive_summary}`
    }

    try {
      const result = await callAIAgent(message, TREND_REPORT_AGENT_ID)
      if (result.success) {
        const parsed = parseAgentResponse(result?.response?.result)
        const data = (parsed ?? {}) as TrendReportResult
        setTrendResult(data)
        setHistory(prev => [{
          id: generateId(),
          type: 'trend',
          query: trendContext.trim() || 'Trend Report Generation',
          timestamp: new Date().toISOString(),
          data,
        }, ...prev])
      } else {
        setTrendError(result?.error ?? result?.response?.message ?? 'Failed to generate trend report. Please try again.')
      }
    } catch (err) {
      setTrendError('An unexpected error occurred. Please try again.')
    } finally {
      setTrendLoading(false)
      setActiveAgentId(null)
    }
  }, [trendContext, analysisResult])

  const handleTrendFromAnalysis = useCallback(() => {
    if (effectiveAnalysis?.executive_summary) {
      setTrendContext(`Generate a trend report based on this analysis:\n\n${effectiveAnalysis.executive_summary}`)
    }
    setCurrentView('trends')
  }, [effectiveAnalysis])

  // ---- Views ----

  function renderDashboard() {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Welcome to User Research Assistant</h2>
          <p className="text-sm text-gray-500 mt-1">Centralized feedback intelligence across Microsoft Teams, Gmail, and GitHub. Analyze user sentiment, discover themes, and generate actionable trend reports.</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => setCurrentView('analyze')}
            className="group bg-white border border-gray-200 rounded-xl p-6 text-left hover:shadow-lg hover:border-indigo-300 transition-all"
          >
            <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center mb-4 group-hover:bg-indigo-600 transition-colors">
              <FiSearch className="w-6 h-6 text-indigo-600 group-hover:text-white transition-colors" />
            </div>
            <h3 className="text-base font-bold text-gray-800 mb-1">Analyze Feedback</h3>
            <p className="text-xs text-gray-500 leading-relaxed">Run cross-channel feedback analysis with the Research Coordinator. Automatically gathers and unifies insights from Teams, Gmail, and GitHub.</p>
            <span className="inline-flex items-center gap-1 text-xs text-indigo-600 font-medium mt-3 group-hover:gap-2 transition-all">
              Get started <FiArrowRight className="w-3 h-3" />
            </span>
          </button>
          <button
            onClick={() => setCurrentView('trends')}
            className="group bg-white border border-gray-200 rounded-xl p-6 text-left hover:shadow-lg hover:border-purple-300 transition-all"
          >
            <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center mb-4 group-hover:bg-purple-600 transition-colors">
              <FiTrendingUp className="w-6 h-6 text-purple-600 group-hover:text-white transition-colors" />
            </div>
            <h3 className="text-base font-bold text-gray-800 mb-1">Generate Trend Report</h3>
            <p className="text-xs text-gray-500 leading-relaxed">Create comprehensive trend and insight reports. Identifies patterns, sentiment shifts, and priority signals for roadmap planning.</p>
            <span className="inline-flex items-center gap-1 text-xs text-purple-600 font-medium mt-3 group-hover:gap-2 transition-all">
              Create report <FiArrowRight className="w-3 h-3" />
            </span>
          </button>
        </div>

        {/* Summary Metrics (if analysis data exists) */}
        {effectiveAnalysis && (
          <div>
            <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2"><FiBarChart2 className="w-4 h-4 text-indigo-500" /> Latest Analysis Summary</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard label="Total Feedback" value={effectiveAnalysis?.unified_analysis?.total_feedback_count ?? 0} icon={<FiHash className="w-5 h-5 text-indigo-500" />} />
              <MetricCard label="Channels" value={Array.isArray(effectiveAnalysis?.unified_analysis?.channels_analyzed) ? effectiveAnalysis.unified_analysis.channels_analyzed.length : 0} icon={<FiLayers className="w-5 h-5 text-blue-500" />} />
              <MetricCard label="Sentiment" value={effectiveAnalysis?.unified_analysis?.overall_sentiment ?? 'N/A'} icon={<FiActivity className="w-5 h-5 text-amber-500" />} color={getSentimentColor(effectiveAnalysis?.unified_analysis?.overall_sentiment ?? '')} />
              <MetricCard label="Themes" value={Array.isArray(effectiveAnalysis?.unified_analysis?.key_themes) ? effectiveAnalysis.unified_analysis.key_themes.length : 0} icon={<FiTarget className="w-5 h-5 text-purple-500" />} />
            </div>
          </div>
        )}

        {/* Agent Status */}
        <AgentStatusPanel activeAgentId={activeAgentId} />
      </div>
    )
  }

  function renderAnalyze() {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Analyze Feedback</h2>
          <p className="text-sm text-gray-500 mt-1">Query your research coordinator to analyze user feedback across all connected channels.</p>
        </div>

        {/* Input Form */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Research Query</label>
            <textarea
              value={analysisQuery}
              onChange={(e) => setAnalysisQuery(e.target.value)}
              placeholder="e.g., Analyze user feedback about the new dashboard feature..."
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
              rows={3}
            />
          </div>

          {/* Optional Filters */}
          <div className="border-t border-gray-100 pt-4">
            <div className="flex items-center gap-2 mb-3">
              <FiFilter className="w-4 h-4 text-gray-400" />
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Optional Filters</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Date From</label>
                <input
                  type="date"
                  value={analysisDateFrom}
                  onChange={(e) => setAnalysisDateFrom(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Date To</label>
                <input
                  type="date"
                  value={analysisDateTo}
                  onChange={(e) => setAnalysisDateTo(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="mt-3">
              <label className="block text-xs font-medium text-gray-500 mb-1">Keywords (comma-separated)</label>
              <input
                type="text"
                value={analysisKeywords}
                onChange={(e) => setAnalysisKeywords(e.target.value)}
                placeholder="e.g., performance, dark mode, onboarding"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Channel Toggles */}
          <div className="border-t border-gray-100 pt-4">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-3">Channels</span>
            <div className="flex flex-wrap gap-3">
              <label className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border cursor-pointer transition-all text-sm font-medium ${channelTeams ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
                <input type="checkbox" checked={channelTeams} onChange={(e) => setChannelTeams(e.target.checked)} className="sr-only" />
                <AiOutlineTeam className="w-4 h-4" />
                <span>Teams</span>
                <div className={`w-4 h-4 rounded border flex items-center justify-center ${channelTeams ? 'bg-indigo-600 border-indigo-600' : 'border-gray-300'}`}>
                  {channelTeams && <FiCheckCircle className="w-3 h-3 text-white" />}
                </div>
              </label>
              <label className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border cursor-pointer transition-all text-sm font-medium ${channelGmail ? 'bg-red-50 border-red-300 text-red-700' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
                <input type="checkbox" checked={channelGmail} onChange={(e) => setChannelGmail(e.target.checked)} className="sr-only" />
                <HiOutlineMail className="w-4 h-4" />
                <span>Gmail</span>
                <div className={`w-4 h-4 rounded border flex items-center justify-center ${channelGmail ? 'bg-red-600 border-red-600' : 'border-gray-300'}`}>
                  {channelGmail && <FiCheckCircle className="w-3 h-3 text-white" />}
                </div>
              </label>
              <label className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border cursor-pointer transition-all text-sm font-medium ${channelGithub ? 'bg-gray-100 border-gray-400 text-gray-700' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
                <input type="checkbox" checked={channelGithub} onChange={(e) => setChannelGithub(e.target.checked)} className="sr-only" />
                <VscGithub className="w-4 h-4" />
                <span>GitHub</span>
                <div className={`w-4 h-4 rounded border flex items-center justify-center ${channelGithub ? 'bg-gray-700 border-gray-700' : 'border-gray-300'}`}>
                  {channelGithub && <FiCheckCircle className="w-3 h-3 text-white" />}
                </div>
              </label>
            </div>
          </div>

          {/* Submit */}
          <button
            onClick={handleAnalyze}
            disabled={analysisLoading || !analysisQuery.trim()}
            className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-indigo-600 text-white rounded-lg font-semibold text-sm hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm hover:shadow-md"
          >
            {analysisLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <FiSearch className="w-4 h-4" />
                Analyze Feedback
              </>
            )}
          </button>
        </div>

        {/* Loading */}
        {analysisLoading && <LoadingSpinner message="Coordinating feedback analysis across channels..." />}

        {/* Error */}
        {analysisError && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-1">
              <FiAlertCircle className="w-4 h-4 text-red-500" />
              <h4 className="text-sm font-semibold text-red-700">Analysis Failed</h4>
            </div>
            <p className="text-xs text-red-600">{analysisError}</p>
            <button onClick={handleAnalyze} className="mt-3 text-xs text-red-700 underline font-medium">Retry</button>
          </div>
        )}

        {/* Results */}
        {!analysisLoading && effectiveAnalysis && (
          <>
            <AnalysisResultsView data={effectiveAnalysis} />
            <button
              onClick={handleTrendFromAnalysis}
              className="flex items-center gap-2 px-5 py-3 bg-purple-600 text-white rounded-lg font-semibold text-sm hover:bg-purple-700 transition-colors shadow-sm hover:shadow-md"
            >
              <FiTrendingUp className="w-4 h-4" />
              Generate Trend Report from This Data
            </button>
          </>
        )}
      </div>
    )
  }

  function renderTrends() {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Trend Reports</h2>
          <p className="text-sm text-gray-500 mt-1">Generate structured trend and insight reports from aggregated feedback data.</p>
        </div>

        {/* Input */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Report Context (optional)</label>
            <textarea
              value={trendContext}
              onChange={(e) => setTrendContext(e.target.value)}
              placeholder="Provide specific context, focus areas, or leave empty for a general trend report..."
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
              rows={4}
            />
          </div>
          {analysisResult?.executive_summary && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3">
              <p className="text-[10px] font-semibold text-indigo-600 uppercase mb-1">Analysis context available</p>
              <p className="text-xs text-indigo-700">Your latest feedback analysis will be included as context for the trend report.</p>
            </div>
          )}
          <button
            onClick={handleGenerateTrend}
            disabled={trendLoading}
            className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-purple-600 text-white rounded-lg font-semibold text-sm hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm hover:shadow-md"
          >
            {trendLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <FiTrendingUp className="w-4 h-4" />
                Generate Report
              </>
            )}
          </button>
        </div>

        {/* Loading */}
        {trendLoading && <LoadingSpinner message="Generating trend insights..." />}

        {/* Error */}
        {trendError && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-1">
              <FiAlertCircle className="w-4 h-4 text-red-500" />
              <h4 className="text-sm font-semibold text-red-700">Report Generation Failed</h4>
            </div>
            <p className="text-xs text-red-600">{trendError}</p>
            <button onClick={handleGenerateTrend} className="mt-3 text-xs text-red-700 underline font-medium">Retry</button>
          </div>
        )}

        {/* Results */}
        {!trendLoading && effectiveTrend && <TrendReportView data={effectiveTrend} />}
      </div>
    )
  }

  function renderHistory() {
    const entries = showSampleData && history.length === 0
      ? [
          { id: 'sample-1', type: 'analysis' as const, query: 'Analyze feedback about new dashboard feature', timestamp: '2026-02-25T09:00:00Z', data: SAMPLE_ANALYSIS },
          { id: 'sample-2', type: 'trend' as const, query: 'Q1 2026 Trend Report', timestamp: '2026-02-25T10:30:00Z', data: SAMPLE_TREND },
        ]
      : history

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">History</h2>
          <p className="text-sm text-gray-500 mt-1">Review past analyses and trend reports from this session.</p>
        </div>

        {entries.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
            <FiClock className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-gray-700 mb-1">No history yet</h3>
            <p className="text-xs text-gray-400 mb-4">Run an analysis or generate a trend report to see results here.</p>
            <button onClick={() => setCurrentView('analyze')} className="text-xs text-indigo-600 font-medium hover:underline">Start an analysis</button>
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => (
              <div key={entry.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${entry.type === 'analysis' ? 'bg-indigo-100' : 'bg-purple-100'}`}>
                    {entry.type === 'analysis' ? <FiSearch className="w-4 h-4 text-indigo-600" /> : <FiTrendingUp className="w-4 h-4 text-purple-600" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${entry.type === 'analysis' ? 'bg-indigo-100 text-indigo-700' : 'bg-purple-100 text-purple-700'}`}>
                        {entry.type === 'analysis' ? 'Analysis' : 'Trend Report'}
                      </span>
                      <span className="text-[11px] text-gray-400 flex items-center gap-1"><FiClock className="w-3 h-3" />{new Date(entry.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="text-sm font-medium text-gray-800 truncate">{entry.query}</p>
                    {entry.type === 'analysis' && entry.data && (
                      <p className="text-xs text-gray-500 mt-1">{(entry.data as AnalysisResult)?.unified_analysis?.total_feedback_count ?? 0} feedback items across {Array.isArray((entry.data as AnalysisResult)?.unified_analysis?.channels_analyzed) ? (entry.data as AnalysisResult).unified_analysis.channels_analyzed.length : 0} channels</p>
                    )}
                    {entry.type === 'trend' && entry.data && (
                      <p className="text-xs text-gray-500 mt-1">{(entry.data as TrendReportResult)?.report_title ?? 'Trend Report'}</p>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      if (entry.type === 'analysis' && entry.data) {
                        setAnalysisResult(entry.data as AnalysisResult)
                        setCurrentView('analyze')
                      } else if (entry.type === 'trend' && entry.data) {
                        setTrendResult(entry.data as TrendReportResult)
                        setCurrentView('trends')
                      }
                    }}
                    className="text-xs text-indigo-600 font-medium hover:underline flex-shrink-0"
                  >
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  // ---- Render ----

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-50 flex">
        <Sidebar currentView={currentView} setCurrentView={setCurrentView} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="flex-1 min-w-0 flex flex-col">
          {/* Top bar */}
          <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-lg border-b border-gray-200 px-4 lg:px-8 py-3 flex items-center gap-4">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100">
              <FiMenu className="w-5 h-5 text-gray-600" />
            </button>
            <div className="flex-1" />

            {/* Sample Data Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 font-medium">Sample Data</span>
              <button
                onClick={() => setShowSampleData(!showSampleData)}
                className={`relative w-10 h-5 rounded-full transition-colors ${showSampleData ? 'bg-indigo-600' : 'bg-gray-300'}`}
              >
                <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${showSampleData ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </button>
            </div>
          </header>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4 lg:p-8">
            <div className="max-w-5xl mx-auto">
              {currentView === 'dashboard' && renderDashboard()}
              {currentView === 'analyze' && renderAnalyze()}
              {currentView === 'trends' && renderTrends()}
              {currentView === 'history' && renderHistory()}
            </div>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
