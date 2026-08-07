import React, { useState } from 'react'
import type { ImportedSkillInfo } from '../types'

interface Props {
  agentName: string
  skills: ImportedSkillInfo[]
  conflicts: string[]
  onConfirm: (force: boolean) => void
  onClose: () => void
}

const ImportSkillModal: React.FC<Props> = ({
  agentName,
  skills,
  conflicts,
  onConfirm,
  onClose
}) => {
  const [forceOverwrite, setForceOverwrite] = useState(false)

  const handleConfirm = () => {
    onConfirm(forceOverwrite)
  }

  const hasConflicts = conflicts.length > 0

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800">导入 Skill 包</h2>
          <p className="text-sm text-slate-500 mt-1">
            即将导入 {skills.length} 个 Skill 到 {agentName}
          </p>
        </div>

        {/* 内容 */}
        <div className="p-6 max-h-80 overflow-y-auto">
          {/* Skill 列表 */}
          <div className="space-y-2 mb-4">
            {skills.map(skill => (
              <div
                key={skill.entryPath}
                className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200"
              >
                <span className="text-lg">📦</span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-800 truncate">{skill.name}</p>
                  <p className="text-xs text-slate-400 truncate">{skill.entryPath}</p>
                </div>
              </div>
            ))}
          </div>

          {/* 冲突警告 */}
          {hasConflicts && (
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 mb-4">
              <p className="text-sm text-amber-800">
                <span className="font-medium">冲突提醒：</span>
                以下 Skill 在目标目录中已存在：
                {conflicts.join('、')}
              </p>
            </div>
          )}

          {/* 强制覆盖选项 */}
          {hasConflicts && (
            <label className="flex items-center gap-2 p-3 bg-red-50 rounded-lg border border-red-200 cursor-pointer">
              <input
                type="checkbox"
                checked={forceOverwrite}
                onChange={e => setForceOverwrite(e.target.checked)}
                className="w-4 h-4 rounded border-red-300 text-red-500 focus:ring-red-500"
              />
              <span className="text-sm text-red-800">
                强制覆盖已存在的 Skill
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
            disabled={hasConflicts && !forceOverwrite}
            className="px-5 py-2.5 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            确认导入
          </button>
        </div>
      </div>
    </div>
  )
}

export default ImportSkillModal
