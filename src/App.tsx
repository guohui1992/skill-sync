import { useState, useEffect, useCallback } from 'react'
import type { Agent, Skill, AppConfig, Language } from './types'
import AgentSidebar from './components/AgentSidebar'
import SkillList from './components/SkillList'
import SyncBar from './components/SyncBar'
import AgentModal from './components/AgentModal'
import SyncModal from './components/SyncModal'
import ConflictModal from './components/ConflictModal'
import type { SyncResult } from './types'

function App() {
  const [agents, setAgents] = useState<Agent[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null) // null 表示全部
  const [selectedSkillIds, setSelectedSkillIds] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [scanning, setScanning] = useState(false)
  const [lastScanTime, setLastScanTime] = useState<number | null>(null)
  const [lastSelectedSkill, setLastSelectedSkill] = useState<Skill | null>(null)
  const [expandedSkillId, setExpandedSkillId] = useState<string | null>(null)

  // Modal 状态
  const [showAgentModal, setShowAgentModal] = useState(false)
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null)
  const [showSyncModal, setShowSyncModal] = useState(false)
  const [showConflictModal, setShowConflictModal] = useState(false)
  const [conflictData, setConflictData] = useState<{ skill: Skill; targetAgentId: string } | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [syncResults, setSyncResults] = useState<SyncResult[]>([])

  // 菜单语言
  const [language, setLanguage] = useState<Language>('zh-CN')

  // 初始化加载
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const config = await window.electronAPI.getConfig()
      setAgents(config.agents)
      setLastScanTime(config.lastScanTime)
      if (config.language) {
        setLanguage(config.language)
      }

      const cachedSkills = await window.electronAPI.getSkillsCache()
      setSkills(cachedSkills)
    } catch (error) {
      console.error('Failed to load data:', error)
    } finally {
      setLoading(false)
    }
  }

  // 扫描 skills
  const handleScan = async () => {
    setScanning(true)
    try {
      const scannedSkills = await window.electronAPI.scanSkills()
      setSkills(scannedSkills)
      const config = await window.electronAPI.getConfig()
      setLastScanTime(config.lastScanTime)
    } catch (error) {
      console.error('Failed to scan skills:', error)
    } finally {
      setScanning(false)
    }
  }

  // 保存配置
  const handleSaveConfig = useCallback(async (newAgents: Agent[]) => {
    const config: AppConfig = { agents: newAgents, lastScanTime, language }
    await window.electronAPI.saveConfig(config)
    setAgents(newAgents)
  }, [lastScanTime, language])

  // 切换菜单语言
  const handleToggleLanguage = async (lang: Language) => {
    if (lang === language) return
    setLanguage(lang)
    try {
      await window.electronAPI.setLanguage(lang)
    } catch (error) {
      console.error('Failed to set language:', error)
    }
  }

  // 添加/编辑 Agent
  const handleAddAgent = () => {
    setEditingAgent(null)
    setShowAgentModal(true)
  }

  const handleEditAgent = (agent: Agent) => {
    setEditingAgent(agent)
    setShowAgentModal(true)
  }

  const handleDeleteAgent = async (agentId: string) => {
    const agent = agents.find(a => a.id === agentId)
    if (!agent || agent.isBuiltIn) return

    const newAgents = agents.filter(a => a.id !== agentId)
    await handleSaveConfig(newAgents)
  }

  // Skill 选择
  const handleSelectSkill = (skillId: string, checked: boolean) => {
    const newSelected = new Set(selectedSkillIds)
    if (checked) {
      newSelected.add(skillId)
    } else {
      newSelected.delete(skillId)
    }
    setSelectedSkillIds(newSelected)
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedSkillIds(new Set(filteredSkills.map(s => s.id)))
    } else {
      setSelectedSkillIds(new Set())
    }
  }

  // 同步操作
  const handleSyncClick = () => {
    if (selectedSkillIds.size === 0) return
    setShowSyncModal(true)
  }

  const handleSyncConfirm = async (targetAgentIds: string[], force: boolean) => {
    setShowSyncModal(false)
    setSyncing(true)

    const selectedSkills = skills.filter(s => selectedSkillIds.has(s.id))
    try {
      const results = await window.electronAPI.syncSkillsBatch(selectedSkills, targetAgentIds, force)

      // 检查是否有冲突
      const conflicts = results.filter(r => r.conflict)
      if (conflicts.length > 0 && !force) {
        // 有冲突但用户没选强制，先处理成功的
        const successResults = results.filter(r => r.success)
        setSyncResults(successResults)
      } else {
        setSyncResults(results)
      }

      // 如果有冲突且未强制，弹出冲突处理框
      const unresolvedConflicts = results.filter(r => r.conflict && !force)
      if (unresolvedConflicts.length > 0) {
        const firstConflict = unresolvedConflicts[0]
        const skill = selectedSkills.find(s => s.id === firstConflict.skillId)
        if (skill) {
          setConflictData({ skill, targetAgentId: firstConflict.targetAgentId })
          setShowConflictModal(true)
        }
      }
    } catch (error) {
      console.error('Sync failed:', error)
    } finally {
      setSyncing(false)
    }
  }

  const handleConflictResolve = async (action: 'overwrite' | 'skip') => {
    if (!conflictData) return

    if (action === 'overwrite') {
      const result = await window.electronAPI.syncSkill(conflictData.skill, conflictData.targetAgentId, true)
      if (result.success) {
        setSyncResults(prev => [...prev, {
          skillId: conflictData.skill.id,
          targetAgentId: conflictData.targetAgentId,
          success: true
        }])
      }
    }

    setShowConflictModal(false)
    setConflictData(null)
  }

  // 导入导出
  const handleExport = async () => {
    await window.electronAPI.exportConfig()
  }

  const handleImport = async () => {
    const result = await window.electronAPI.importConfig()
    if (result && 'agents' in result) {
      setAgents(result.agents)
    }
  }

  // 监听菜单动作与语言变更（菜单栏切换时同步 UI）
  useEffect(() => {
    window.electronAPI.onMenuAction((action) => {
      if (action === 'refresh') handleScan()
      else if (action === 'import') handleImport()
      else if (action === 'export') handleExport()
    })

    window.electronAPI.onLanguageChanged((lang) => {
      setLanguage(lang)
    })
  }, [])

  // 过滤 skill
  const filteredSkills = skills.filter(skill => {
    const matchesAgent = !selectedAgentId || skill.agentId === selectedAgentId
    const matchesSearch = !searchQuery ||
      skill.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      skill.relativePath.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesAgent && matchesSearch
  })

  // 计算选中的 skill 对象
  const selectedSkills = skills.filter(s => selectedSkillIds.has(s.id))

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* 顶部标题栏 */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/20">
            <span className="text-white text-xl">🔄</span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">SkillSync</h1>
            <p className="text-xs text-slate-400">本地 Skill 管理与跨 Agent 同步工具</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* 搜索框 */}
          <div className="relative">
            <input
              type="text"
              placeholder="搜索 Skill..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-64 pl-10 pr-4 py-2 bg-slate-100 border border-transparent rounded-lg text-sm focus:outline-none focus:border-primary-300 focus:bg-white transition-colors"
            />
            <svg className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          {/* 扫描按钮 */}
          <button
            onClick={handleScan}
            disabled={scanning}
            className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg shadow-primary-500/20"
          >
            <svg className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {scanning ? '扫描中...' : '刷新'}
          </button>

          {/* 导入导出 */}
          <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
            <button
              onClick={handleImport}
              className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              title="导入配置"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            </button>
            <button
              onClick={handleExport}
              className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              title="导出配置"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </button>
          </div>

          {/* 语言切换 */}
          <div className="flex items-center border-l border-slate-200 pl-3">
            <div className="flex items-center rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
              <button
                onClick={() => handleToggleLanguage('zh-CN')}
                className={`px-2.5 py-1.5 rounded-md transition-colors ${language === 'zh-CN' ? 'bg-white text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                中文
              </button>
              <button
                onClick={() => handleToggleLanguage('en')}
                className={`px-2.5 py-1.5 rounded-md transition-colors ${language === 'en' ? 'bg-white text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* 主内容区 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 左侧 Agent 侧边栏 */}
        <AgentSidebar
          agents={agents}
          selectedAgentId={selectedAgentId}
          onSelectAgent={setSelectedAgentId}
          onAddAgent={handleAddAgent}
          onEditAgent={handleEditAgent}
          onDeleteAgent={handleDeleteAgent}
          skills={skills}
        />

        {/* 右侧 Skill 列表 */}
        <SkillList
          skills={filteredSkills}
          selectedSkillIds={selectedSkillIds}
          expandedSkillId={expandedSkillId}
          lastSelectedSkill={lastSelectedSkill}
          onSelectSkill={handleSelectSkill}
          onSelectAll={handleSelectAll}
          onToggleExpand={(skill) => {
            setExpandedSkillId(expandedSkillId === skill.id ? null : skill.id)
            setLastSelectedSkill(skill)
          }}
          allSelected={filteredSkills.length > 0 && filteredSkills.every(s => selectedSkillIds.has(s.id))}
        />
      </div>

      {/* 底部同步栏 */}
      <SyncBar
        selectedCount={selectedSkillIds.size}
        onSyncClick={handleSyncClick}
        syncing={syncing}
        syncResults={syncResults}
        onClearResults={() => setSyncResults([])}
      />

      {/* Agent 管理弹窗 */}
      {showAgentModal && (
        <AgentModal
          agent={editingAgent}
          onSave={async (newAgent) => {
            let newAgents: Agent[]
            if (editingAgent) {
              newAgents = agents.map(a => a.id === editingAgent.id ? { ...a, ...newAgent } : a)
            } else {
              newAgents = [...agents, { ...newAgent, id: `custom-${Date.now()}`, isBuiltIn: false }]
            }
            await handleSaveConfig(newAgents)
            setShowAgentModal(false)
          }}
          onClose={() => setShowAgentModal(false)}
        />
      )}

      {/* 同步目标选择弹窗 */}
      {showSyncModal && (
        <SyncModal
          agents={agents}
          selectedSkills={selectedSkills}
          onConfirm={handleSyncConfirm}
          onClose={() => setShowSyncModal(false)}
        />
      )}

      {/* 冲突处理弹窗 */}
      {showConflictModal && conflictData && (
        <ConflictModal
          skill={conflictData.skill}
          targetAgentId={conflictData.targetAgentId}
          onOverwrite={() => handleConflictResolve('overwrite')}
          onSkip={() => handleConflictResolve('skip')}
          onClose={() => setShowConflictModal(false)}
        />
      )}
    </div>
  )
}

export default App
