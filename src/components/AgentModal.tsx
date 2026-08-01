import React, { useState, useEffect } from 'react'
import type { Agent } from '../types'

interface Props {
  agent: Agent | null
  onSave: (agent: Omit<Agent, 'id' | 'isBuiltIn'>) => void
  onClose: () => void
}

const AgentModal: React.FC<Props> = ({ agent, onSave, onClose }) => {
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('🔧')
  const [skillRootPath, setSkillRootPath] = useState('')

  useEffect(() => {
    if (agent) {
      setName(agent.name)
      setIcon(agent.icon)
      setSkillRootPath(agent.skillRootPath)
    }
  }, [agent])

  const handleBrowse = async () => {
    const path = await window.electronAPI.selectDirectory()
    if (path) {
      setSkillRootPath(path)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !skillRootPath.trim()) return
    onSave({ name: name.trim(), icon, skillRootPath: skillRootPath.trim() })
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">
            {agent ? '编辑 Agent' : '添加自定义 Agent'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 表单 */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* 名称 */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">名称</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="例如：Claude Code"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              required
            />
          </div>

          {/* 图标 */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">图标</label>
            <div className="flex gap-2 flex-wrap">
              {['🤖', '📝', '🧩', '💡', '🔧', '⚡', '🎯', '🚀', '🎨', '📦', '🔮', '🌟'].map(emoji => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setIcon(emoji)}
                  className={`w-10 h-10 text-xl rounded-lg border-2 transition-colors ${
                    icon === emoji
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Skill 目录 */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Skill 目录路径</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={skillRootPath}
                onChange={e => setSkillRootPath(e.target.value)}
                placeholder="例如：C:\Users\xxx\.claude\skills"
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              />
              <button
                type="button"
                onClick={handleBrowse}
                className="px-4 py-2.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors"
              >
                浏览
              </button>
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors font-medium"
            >
              保存
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AgentModal
