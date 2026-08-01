import React from 'react'
import type { Skill } from '../types'

interface Props {
  skill: Skill
  targetAgentId: string
  onOverwrite: () => void
  onSkip: () => void
  onClose: () => void
}

const ConflictModal: React.FC<Props> = ({ skill, targetAgentId, onOverwrite, onSkip, onClose }) => {
  // 获取 agent 名称
  const getAgentName = (agentId: string) => {
    const names: Record<string, string> = {
      'claude-code': 'Claude Code',
      'cursor': 'Cursor',
      'workbuddy': 'WorkBuddy',
      'windic': 'WindiC'
    }
    return names[agentId] || agentId
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
              <span className="text-xl">⚠️</span>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">发现冲突</h2>
              <p className="text-sm text-slate-500">目标目录已存在同名 Skill</p>
            </div>
          </div>
        </div>

        {/* 内容 */}
        <div className="p-6">
          <div className="bg-slate-50 rounded-lg p-4 mb-4">
            <p className="text-sm text-slate-600 mb-2">
              <span className="font-medium text-slate-800">{skill.name}</span>
            </p>
            <p className="text-xs text-slate-400">
              路径：{skill.relativePath}
            </p>
          </div>

          <p className="text-sm text-slate-600 mb-4">
            目标 Agent <span className="font-medium">{getAgentName(targetAgentId)}</span> 的目录下已存在同名 Skill。
          </p>

          <div className="flex gap-3">
            <button
              onClick={onSkip}
              className="flex-1 px-4 py-2.5 text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
            >
              跳过此文件
            </button>
            <button
              onClick={onOverwrite}
              className="flex-1 px-4 py-2.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-medium"
            >
              覆盖目标
            </button>
          </div>
        </div>

        {/* 底部 */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 rounded-b-2xl">
          <button
            onClick={onClose}
            className="w-full text-sm text-slate-500 hover:text-slate-700 text-center"
          >
            取消全部同步
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConflictModal
