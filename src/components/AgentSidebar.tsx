import React, { useState, useRef, useEffect } from 'react'
import type { Agent, Skill } from '../types'

interface Props {
  agents: Agent[]
  selectedAgentId: string | null
  onSelectAgent: (id: string | null) => void
  onAddAgent: () => void
  onEditAgent: (agent: Agent) => void
  onDeleteAgent: (id: string) => void
  onImportSkill: (agent: Agent) => void
  skills: Skill[]
}

const AgentSidebar: React.FC<Props> = ({
  agents,
  selectedAgentId,
  onSelectAgent,
  onAddAgent,
  onEditAgent,
  onDeleteAgent,
  onImportSkill,
  skills
}) => {
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; agent: Agent } | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // 统计每个 agent 的 skill 数量
  const getSkillCount = (agentId: string) => {
    return skills.filter(s => s.agentId === agentId).length
  }

  // 右键菜单
  const handleContextMenu = (e: React.MouseEvent, agent: Agent) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY, agent })
  }

  // 点击其他地方关闭菜单
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setContextMenu(null)
      }
    }
    document.addEventListener('click', handleClick)
    return () => document.removeEventListener('click', handleClick)
  }, [])

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0">
      {/* 标题 */}
      <div className="px-4 py-4 border-b border-slate-100">
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Agent 列表</h2>
      </div>

      {/* Agent 列表 */}
      <div className="flex-1 overflow-y-auto py-2">
        {/* 全部选项 */}
        <button
          onClick={() => onSelectAgent(null)}
          className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-colors ${
            selectedAgentId === null
              ? 'bg-primary-50 text-primary-700 border-r-2 border-primary-500'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <span className="text-xl">🌐</span>
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">全部 Agent</p>
            <p className="text-xs text-slate-400">{skills.length} 个 Skill</p>
          </div>
        </button>

        {/* 分隔线 */}
        <div className="my-2 mx-4 border-t border-slate-100"></div>

        {/* Agent 项 */}
        {agents.map(agent => (
          <div
            key={agent.id}
            className={`group relative px-4 py-3 flex items-center gap-3 cursor-pointer transition-colors ${
              selectedAgentId === agent.id
                ? 'bg-primary-50 border-r-2 border-primary-500'
                : 'hover:bg-slate-50'
            }`}
            onClick={() => onSelectAgent(agent.id)}
            onContextMenu={(e) => handleContextMenu(e, agent)}
          >
            <span className="text-xl">{agent.icon}</span>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-slate-800 truncate">{agent.name}</p>
              <p className="text-xs text-slate-400">{getSkillCount(agent.id)} 个 Skill</p>
              <p className="text-xs text-slate-400 truncate" title={agent.skillRootPath}>
                {agent.skillRootPath.replace(/\\/g, '/').replace(/\//g, ' / ')}
              </p>
            </div>

            {/* 操作按钮 */}
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={(e) => { e.stopPropagation(); onEditAgent(agent) }}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded transition-colors"
                title="编辑"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
              {!agent.isBuiltIn && (
                <button
                  onClick={(e) => { e.stopPropagation(); onDeleteAgent(agent.id) }}
                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                  title="删除"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* 添加 Agent 按钮 */}
      <div className="p-4 border-t border-slate-100">
        <button
          onClick={onAddAgent}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          添加自定义 Agent
        </button>
      </div>

      {/* 右键菜单 */}
      {contextMenu && (
        <div
          ref={menuRef}
          className="fixed bg-white rounded-lg shadow-xl border border-slate-200 py-1 z-50 min-w-[160px]"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          <button
            onClick={() => {
              onImportSkill(contextMenu.agent)
              setContextMenu(null)
            }}
            className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            导入 Skill 包
          </button>
          <button
            onClick={() => {
              onEditAgent(contextMenu.agent)
              setContextMenu(null)
            }}
            className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            编辑 Agent
          </button>
          {!contextMenu.agent.isBuiltIn && (
            <button
              onClick={() => {
                onDeleteAgent(contextMenu.agent.id)
                setContextMenu(null)
              }}
              className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              删除 Agent
            </button>
          )}
        </div>
      )}
    </aside>
  )
}

export default AgentSidebar
