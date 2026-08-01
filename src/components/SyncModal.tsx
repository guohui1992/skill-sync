import React, { useState } from 'react'
import type { Agent, Skill } from '../types'

interface Props {
  agents: Agent[]
  selectedSkills: Skill[]
  onConfirm: (targetAgentIds: string[], force: boolean) => void
  onClose: () => void
}

const SyncModal: React.FC<Props> = ({ agents, selectedSkills, onConfirm, onClose }) => {
  const [selectedTargetIds, setSelectedTargetIds] = useState<Set<string>>(new Set())
  const [forceOverwrite, setForceOverwrite] = useState(false)

  // 过滤掉源 agent
  const availableTargets = agents.filter(agent => {
    const sourceAgentIds = new Set(selectedSkills.map(s => s.agentId))
    return !sourceAgentIds.has(agent.id)
  })

  const toggleTarget = (agentId: string) => {
    const newSelected = new Set(selectedTargetIds)
    if (newSelected.has(agentId)) {
      newSelected.delete(agentId)
    } else {
      newSelected.add(agentId)
    }
    setSelectedTargetIds(newSelected)
  }

  const handleConfirm = () => {
    if (selectedTargetIds.size === 0) return
    onConfirm(Array.from(selectedTargetIds), forceOverwrite)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800">选择同步目标</h2>
          <p className="text-sm text-slate-500 mt-1">
            将 {selectedSkills.length} 个 Skill 同步到以下 Agent
          </p>
        </div>

        {/* 内容 */}
        <div className="p-6 max-h-80 overflow-y-auto">
          {availableTargets.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <p>没有可用的目标 Agent</p>
              <p className="text-sm mt-1">选择的 Skill 可能来自所有已配置的 Agent</p>
            </div>
          ) : (
            <div className="space-y-2">
              {availableTargets.map(agent => (
                <label
                  key={agent.id}
                  className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    selectedTargetIds.has(agent.id)
                      ? 'border-primary-300 bg-primary-50'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedTargetIds.has(agent.id)}
                    onChange={() => toggleTarget(agent.id)}
                    className="w-5 h-5 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-xl">{agent.icon}</span>
                  <span className="font-medium text-slate-800">{agent.name}</span>
                </label>
              ))}
            </div>
          )}

          {/* 强制覆盖选项 */}
          {selectedTargetIds.size > 0 && (
            <label className="flex items-center gap-2 mt-4 p-3 bg-amber-50 rounded-lg border border-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={forceOverwrite}
                onChange={e => setForceOverwrite(e.target.checked)}
                className="w-4 h-4 rounded border-amber-300 text-amber-500 focus:ring-amber-500"
              />
              <span className="text-sm text-amber-800">
                如果目标目录已存在同名 Skill，强制覆盖
              </span>
            </label>
          )}
        </div>

        {/* 底部 */}
        <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleConfirm}
            disabled={selectedTargetIds.size === 0}
            className="px-5 py-2.5 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            确认同步
          </button>
        </div>
      </div>
    </div>
  )
}

export default SyncModal
