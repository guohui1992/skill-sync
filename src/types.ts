export type Language = 'zh-CN' | 'en'

export interface Agent {
  id: string
  name: string
  icon: string
  skillRootPath: string
  isBuiltIn: boolean
}

export interface Skill {
  id: string
  name: string
  description: string
  agentId: string
  agentName: string
  relativePath: string
  fullPath: string
  lastModified: number
}

export interface AppConfig {
  agents: Agent[]
  lastScanTime: number | null
  language?: Language
}

export interface SyncResult {
  skillId: string
  targetAgentId: string
  success: boolean
  conflict?: boolean
  error?: string
}

// Electron API 接口声明
declare global {
  interface Window {
    electronAPI: {
      getConfig: () => Promise<AppConfig>
      saveConfig: (config: AppConfig) => Promise<{ success: boolean }>
      getSkillsCache: () => Promise<Skill[]>
      scanSkills: () => Promise<Skill[]>
      syncSkill: (skill: Skill, targetAgentId: string, force?: boolean) => Promise<{ success: boolean; conflict?: boolean; error?: string }>
      syncSkillsBatch: (skills: Skill[], targetAgentIds: string[], force?: boolean) => Promise<SyncResult[]>
      selectDirectory: () => Promise<string | null>
      openSkillPath: (fullPath: string) => void
      exportConfig: () => Promise<string | null>
      importConfig: () => Promise<AppConfig | { error: string } | null>
      getLanguage: () => Promise<Language>
      setLanguage: (lang: Language) => Promise<{ success: boolean }>
      onMenuAction: (callback: (action: string) => void) => void
      onLanguageChanged: (callback: (lang: Language) => void) => void
    }
  }
}
