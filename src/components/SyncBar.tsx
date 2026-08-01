import React from 'react'
import type { SyncResult } from '../types'

interface Props {
  selectedCount: number
  onSyncClick: () => void
  syncing: boolean
  syncResults: SyncResult[]
  onClearResults: () => void
}

const SyncBar: React.FC<Props> = ({
  selectedCount,
  onSyncClick,
  syncing,
  syncResults,
  onClearResults
}) => {
  const successCount = syncResults.filter(r => r.success).length
  const failCount = syncResults.filter(r => !r.success).length

  return (
    <footer className="bg-white border-t border-slate-200 px-6 py-4 shrink-0">
      <div className="flex items-center justify-between">
        {/* 左侧状态 */}
        <div className="flex items-center gap-4">
          {syncResults.length > 0 ? (
            <div className="flex items-center gap-3">
              {successCount > 0 && (
                <span className="flex items-center gap-1.5 text-green-600">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  成功同步 {successCount} 项
                </span>
              )}
              {failCount > 0 && (
                <span className="flex items-center gap-1.5 text-red-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  失败 {failCount} 项
                </span>
              )}
              <button
                onClick={onClearResults}
                className="text-sm text-slate-400 hover:text-slate-600"
              >
                清除
              </button>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              {selectedCount > 0
                ? `已选择 ${selectedCount} 个 Skill`
                : '请从列表中选择要同步的 Skill'}
            </p>
          )}
        </div>

        {/* 右侧同步按钮 */}
        <button
          onClick={onSyncClick}
          disabled={selectedCount === 0 || syncing}
          className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-lg hover:from-primary-600 hover:to-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-primary-500/30 font-medium"
        >
          {syncing ? (
            <>
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              同步中...
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
              </svg>
              同步到...
            </>
          )}
        </button>
      </div>
    </footer>
  )
}

export default SyncBar
