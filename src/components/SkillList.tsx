import React from 'react'
import type { Skill } from '../types'

interface Props {
  skills: Skill[]
  selectedSkillIds: Set<string>
  expandedSkillId: string | null
  lastSelectedSkill: Skill | null
  onSelectSkill: (id: string, checked: boolean) => void
  onSelectAll: (checked: boolean) => void
  onToggleExpand: (skill: Skill) => void
  allSelected: boolean
}

const SkillList: React.FC<Props> = ({
  skills,
  selectedSkillIds,
  expandedSkillId,
  lastSelectedSkill: _lastSelectedSkill,
  onSelectSkill,
  onSelectAll,
  onToggleExpand,
  allSelected
}) => {
  // 获取 agent 图标
  const getAgentIcon = (agentId: string) => {
    const icons: Record<string, string> = {
      'claude-code': '🤖',
      'cursor': '📝',
      'workbuddy': '🧩',
      'windic': '💡'
    }
    return icons[agentId] || '🔧'
  }

  // 格式化时间
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp)
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <main className="flex-1 overflow-y-auto p-6">
      {/* 列表头部 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={e => onSelectAll(e.target.checked)}
              disabled={skills.length === 0}
              className="w-5 h-5 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
            />
            <span className="text-sm text-slate-600">
              全选 {skills.length > 0 && `(${skills.length})`}
            </span>
          </label>
        </div>
        <p className="text-sm text-slate-400">
          {selectedSkillIds.size > 0 && `已选择 ${selectedSkillIds.size} 个 Skill`}
        </p>
      </div>

      {/* Skill 列表 */}
      {skills.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <svg className="w-16 h-16 mb-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-lg font-medium mb-1">暂无 Skill</p>
          <p className="text-sm">点击右上角「刷新」按钮扫描 Skill 目录</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {skills.map(skill => (
            <div
              key={skill.id}
              className={`bg-white rounded-xl border transition-all duration-200 animate-fade-in ${
                selectedSkillIds.has(skill.id)
                  ? 'border-primary-300 shadow-lg shadow-primary-500/10'
                  : 'border-slate-200 hover:border-slate-300 hover:shadow-md'
              }`}
            >
              {/* 卡片主体 */}
              <div className="p-4">
                <div className="flex items-start gap-4">
                  {/* 复选框 */}
                  <input
                    type="checkbox"
                    checked={selectedSkillIds.has(skill.id)}
                    onChange={e => onSelectSkill(skill.id, e.target.checked)}
                    className="mt-1 w-5 h-5 rounded border-slate-300 text-primary-500 focus:ring-primary-500 shrink-0"
                  />

                  {/* 内容 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-slate-800 truncate">{skill.name}</h3>
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-xs rounded-full">
                        {getAgentIcon(skill.agentId)} {skill.agentName}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 mb-2 line-clamp-2">
                      {skill.description || '暂无描述'}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-slate-400">
                      <span className="truncate" title={skill.fullPath}>
                        📁 {skill.relativePath}
                      </span>
                      <span>🕐 {formatTime(skill.lastModified)}</span>
                    </div>
                  </div>

                  {/* 操作按钮 */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => onToggleExpand(skill)}
                      className={`p-2 rounded-lg transition-colors ${
                        expandedSkillId === skill.id
                          ? 'bg-primary-100 text-primary-600'
                          : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                      }`}
                      title={expandedSkillId === skill.id ? '收起详情' : '查看详情'}
                    >
                      <svg className={`w-5 h-5 transition-transform ${expandedSkillId === skill.id ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    <button
                      onClick={() => window.electronAPI.openSkillPath(skill.fullPath)}
                      className="p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 rounded-lg transition-colors"
                      title="打开目录"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>

              {/* 展开详情 */}
              {expandedSkillId === skill.id && (
                <div className="px-4 pb-4 pt-0 border-t border-slate-100 mt-0 animate-slide-up">
                  <div className="pt-4">
                    <p className="text-xs text-slate-400 mb-2">完整路径：</p>
                    <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg font-mono text-xs break-all">
                      {skill.fullPath}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  )
}

export default SkillList
