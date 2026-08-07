import { contextBridge, ipcRenderer } from 'electron'

// 定义暴露给渲染进程的 API
const api = {
  // 配置相关
  getConfig: () => ipcRenderer.invoke('get-config'),
  saveConfig: (config: unknown) => ipcRenderer.invoke('save-config', config),

  // Skill 相关
  getSkillsCache: () => ipcRenderer.invoke('get-skills-cache'),
  scanSkills: () => ipcRenderer.invoke('scan-skills'),

  // 同步相关
  syncSkill: (skill: unknown, targetAgentId: string, force?: boolean) =>
    ipcRenderer.invoke('sync-skill', skill, targetAgentId, force),
  syncSkillsBatch: (skills: unknown[], targetAgentIds: string[], force?: boolean) =>
    ipcRenderer.invoke('sync-skills-batch', skills, targetAgentIds, force),

  // 文件操作
  selectDirectory: () => ipcRenderer.invoke('select-directory'),
  openSkillPath: (fullPath: string) => ipcRenderer.invoke('open-skill-path', fullPath),

  // 导入导出
  exportConfig: () => ipcRenderer.invoke('export-config'),
  importConfig: () => ipcRenderer.invoke('import-config'),

  // Skill 包导入
  importSkillPackage: (agentId: string) => ipcRenderer.invoke('import-skill-package', agentId),
  executeSkillImport: (data: { agentId: string; skillPaths: string[]; zipPath: string; force: boolean }) =>
    ipcRenderer.invoke('execute-skill-import', data),

  // 语言与菜单
  getLanguage: () => ipcRenderer.invoke('get-language'),
  setLanguage: (lang: string) => ipcRenderer.invoke('set-language', lang),
  onMenuAction: (callback: (action: string) => void) => {
    ipcRenderer.on('menu-action', (_event, action: string) => callback(action))
  },
  onLanguageChanged: (callback: (lang: string) => void) => {
    ipcRenderer.on('language-changed', (_event, lang: string) => callback(lang))
  }
}

// 通过 contextBridge 暴露 API
contextBridge.exposeInMainWorld('electronAPI', api)

// 导出类型
export type ElectronAPI = typeof api
