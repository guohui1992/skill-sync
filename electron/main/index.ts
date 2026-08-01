import { app, BrowserWindow, ipcMain, dialog, shell, Menu } from 'electron'
import path from 'path'
import fs from 'fs'
import log from 'electron-log'

// 配置日志
log.transports.file.level = 'info'
log.transports.console.level = 'debug'

// 全局异常捕获
process.on('uncaughtException', (error) => {
  log.error('Uncaught Exception:', error)
  app.exit(1)
})

process.on('unhandledRejection', (reason) => {
  log.error('Unhandled Rejection:', reason)
})

// 配置存储路径
const CONFIG_DIR = path.join(app.getPath('home'), '.skill-sync')
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json')
const CACHE_FILE = path.join(CONFIG_DIR, 'cache.json')

// 默认 agent 配置
const DEFAULT_AGENTS = [
  {
    id: 'claude-code',
    name: 'Claude Code',
    icon: '🤖',
    skillRootPath: path.join(app.getPath('home'), '.claude', 'skills'),
    isBuiltIn: true
  },
  {
    id: 'cursor',
    name: 'Cursor',
    icon: '📝',
    skillRootPath: path.join(app.getPath('home'), '.cursor', 'skills'),
    isBuiltIn: true
  },
  {
    id: 'workbuddy',
    name: 'WorkBuddy',
    icon: '🧩',
    skillRootPath: path.join(app.getPath('home'), '.workbuddy', 'skills'),
    isBuiltIn: true
  },
  {
    id: 'windic',
    name: 'WindiC',
    icon: '💡',
    skillRootPath: path.join(app.getPath('home'), '.windic', 'skills'),
    isBuiltIn: true
  }
]

// 类型定义
interface Agent {
  id: string
  name: string
  icon: string
  skillRootPath: string
  isBuiltIn: boolean
}

interface Skill {
  id: string
  name: string
  description: string
  agentId: string
  agentName: string
  relativePath: string
  fullPath: string
  lastModified: number
}

interface AppConfig {
  agents: Agent[]
  lastScanTime: number | null
  language?: Language
}

type Language = 'zh-CN' | 'en'

// 确保配置目录存在
function ensureConfigDir() {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true })
  }
}

// 读取原始配置（不做合并，用于语言偏好等字段的内部读取）
function readRawConfig(): Partial<AppConfig> | null {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'))
    }
  } catch (error) {
    log.error('Failed to read raw config:', error)
  }
  return null
}

// 加载配置
function loadConfig(): AppConfig {
  ensureConfigDir()
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const data = fs.readFileSync(CONFIG_FILE, 'utf-8')
      const config = JSON.parse(data)
      // 合并默认 agent，确保内置 agent 始终存在
      const existingIds = (config.agents || []).map((a: Agent) => a.id)
      const missingBuiltIn = DEFAULT_AGENTS.filter(a => !existingIds.includes(a.id))
      return { ...config, agents: [...(config.agents || []), ...missingBuiltIn] }
    }
  } catch (error) {
    log.error('Failed to load config:', error)
  }
  return { agents: DEFAULT_AGENTS, lastScanTime: null }
}

// 保存配置（保留语言偏好字段，避免其它写入覆盖它）
function saveConfig(config: AppConfig) {
  ensureConfigDir()
  if (!config.language) {
    const raw = readRawConfig()
    if (raw && raw.language) {
      config.language = raw.language
    }
  }
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8')
}

// 加载扫描缓存
function loadCache(): Skill[] {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const data = fs.readFileSync(CACHE_FILE, 'utf-8')
      return JSON.parse(data)
    }
  } catch (error) {
    log.error('Failed to load cache:', error)
  }
  return []
}

// 保存扫描缓存
function saveCache(skills: Skill[]) {
  ensureConfigDir()
  fs.writeFileSync(CACHE_FILE, JSON.stringify(skills, null, 2), 'utf-8')
}

// 解析 SKILL.md 提取标题和描述
function parseSkillMarkdown(filePath: string): { name: string; description: string } {
  try {
    const content = fs.readFileSync(filePath, 'utf-8')
    const lines = content.split('\n')

    let name = ''
    let description = ''

    // 尝试从文件开头解析标题（# Title 或 title: xxx）
    for (const line of lines.slice(0, 20)) {
      const titleMatch = line.match(/^#\s+(.+)/)
      if (titleMatch) {
        name = titleMatch[1].trim()
        break
      }
      const titleFieldMatch = line.match(/^title:\s*"(.+)"/i)
      if (titleFieldMatch) {
        name = titleFieldMatch[1].trim()
        break
      }
      const titleFieldMatch2 = line.match(/^title:\s*(.+)/i)
      if (titleFieldMatch2 && !name) {
        name = titleFieldMatch2[1].trim()
        break
      }
    }

    // 如果没有找到标题，使用目录名
    if (!name) {
      name = path.basename(path.dirname(filePath))
    }

    // 尝试提取描述（前几行非标题内容）
    const descLines: string[] = []
    let foundTitle = false
    for (const line of lines) {
      if (foundTitle && descLines.length < 3) {
        const trimmed = line.replace(/^#+\s*/, '').trim()
        if (trimmed && !trimmed.startsWith('-') && !trimmed.startsWith('*')) {
          descLines.push(trimmed)
        }
      }
      if (line.match(/^#\s+.+/)) {
        foundTitle = true
      }
    }
    description = descLines.join(' ').slice(0, 200)

    return { name, description }
  } catch (error) {
    log.error('Failed to parse SKILL.md:', error)
    return { name: path.basename(path.dirname(filePath)), description: '' }
  }
}

// 递归扫描 skill 目录
function scanSkillsForAgent(agent: Agent): Skill[] {
  const skills: Skill[] = []

  if (!fs.existsSync(agent.skillRootPath)) {
    return skills
  }

  try {
    const scanDir = (dir: string, relativePath: string = '') => {
      const entries = fs.readdirSync(dir, { withFileTypes: true })

      for (const entry of entries) {
        if (entry.isDirectory()) {
          const skillFilePath = path.join(dir, entry.name, 'SKILL.md')
          if (fs.existsSync(skillFilePath)) {
            // 这是一个 skill 目录
            const { name, description } = parseSkillMarkdown(skillFilePath)
            const relPath = relativePath ? `${relativePath}/${entry.name}` : entry.name
            const stats = fs.statSync(skillFilePath)

            skills.push({
              id: `${agent.id}:${relPath}`.replace(/:/g, '_'),
              name,
              description,
              agentId: agent.id,
              agentName: agent.name,
              relativePath: relPath,
              fullPath: path.join(dir, entry.name),
              lastModified: stats.mtimeMs
            })
          } else {
            // 继续递归扫描子目录
            scanDir(path.join(dir, entry.name), relativePath ? `${relativePath}/${entry.name}` : entry.name)
          }
        }
      }
    }

    scanDir(agent.skillRootPath)
  } catch (error) {
    log.error(`Failed to scan skills for agent ${agent.id}:`, error)
  }

  return skills
}

// 扫描所有 agent 的 skills
function scanAllSkills(agents: Agent[]): Skill[] {
  const allSkills: Skill[] = []
  for (const agent of agents) {
    const agentSkills = scanSkillsForAgent(agent)
    allSkills.push(...agentSkills)
  }
  return allSkills
}

// 复制 skill 目录到目标
async function syncSkill(skill: Skill, targetAgent: Agent): Promise<{ success: boolean; error?: string; conflict?: boolean }> {
  const targetPath = path.join(targetAgent.skillRootPath, skill.relativePath)

  // 检查目标是否已存在
  if (fs.existsSync(targetPath)) {
    return { success: false, conflict: true }
  }

  try {
    // 确保目标目录的父目录存在
    const targetParent = path.dirname(targetPath)
    if (!fs.existsSync(targetParent)) {
      fs.mkdirSync(targetParent, { recursive: true })
    }

    // 复制整个目录
    copyDirectory(skill.fullPath, targetPath)
    return { success: true }
  } catch (error) {
    log.error('Failed to sync skill:', error)
    return { success: false, error: String(error) }
  }
}

// 递归复制目录
function copyDirectory(src: string, dest: string) {
  fs.mkdirSync(dest, { recursive: true })
  const entries = fs.readdirSync(src, { withFileTypes: true })

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name)
    const destPath = path.join(dest, entry.name)

    if (entry.isDirectory()) {
      copyDirectory(srcPath, destPath)
    } else {
      fs.copyFileSync(srcPath, destPath)
    }
  }
}

// 强制复制 skill 目录到目标（覆盖）
async function forceSyncSkill(skill: Skill, targetAgent: Agent): Promise<{ success: boolean; error?: string }> {
  const targetPath = path.join(targetAgent.skillRootPath, skill.relativePath)

  try {
    // 删除已存在的目标目录
    if (fs.existsSync(targetPath)) {
      fs.rmSync(targetPath, { recursive: true })
    }

    // 确保目标目录的父目录存在
    const targetParent = path.dirname(targetPath)
    if (!fs.existsSync(targetParent)) {
      fs.mkdirSync(targetParent, { recursive: true })
    }

    // 复制整个目录
    copyDirectory(skill.fullPath, targetPath)
    return { success: true }
  } catch (error) {
    log.error('Failed to force sync skill:', error)
    return { success: false, error: String(error) }
  }
}

// Electron 窗口管理
let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    show: false,
    backgroundColor: '#f8fafc'
  })

  // 窗口准备好后再显示，避免白屏闪烁
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  // 加载页面
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// ==================== 多语言菜单 ====================

// 当前菜单语言（模块级状态）
let currentLanguage: Language = 'en'

// 菜单文案字典
const MENU_I18N: Record<Language, {
  file: string; refresh: string; importConfig: string; exportConfig: string; quit: string
  edit: string; undo: string; redo: string; cut: string; copy: string; paste: string
  pasteMatch: string; delete: string; selectAll: string
  view: string; reload: string; forceReload: string; toggleDevTools: string
  resetZoom: string; zoomIn: string; zoomOut: string; toggleFullscreen: string
  window: string; minimize: string; close: string
  help: string; about: string; language: string; zh: string; en: string
}> = {
  'zh-CN': {
    file: '文件', refresh: '刷新技能列表', importConfig: '导入配置', exportConfig: '导出配置', quit: '退出',
    edit: '编辑', undo: '撤销', redo: '重做', cut: '剪切', copy: '复制', paste: '粘贴',
    pasteMatch: '粘贴并匹配样式', delete: '删除', selectAll: '全选',
    view: '视图', reload: '重新加载', forceReload: '强制重新加载', toggleDevTools: '切换开发者工具',
    resetZoom: '重置缩放', zoomIn: '放大', zoomOut: '缩小', toggleFullscreen: '切换全屏',
    window: '窗口', minimize: '最小化', close: '关闭',
    help: '帮助', about: '关于 SkillSync', language: '语言', zh: '简体中文', en: 'English'
  },
  'en': {
    file: 'File', refresh: 'Refresh Skills', importConfig: 'Import Config', exportConfig: 'Export Config', quit: 'Quit',
    edit: 'Edit', undo: 'Undo', redo: 'Redo', cut: 'Cut', copy: 'Copy', paste: 'Paste',
    pasteMatch: 'Paste and Match Style', delete: 'Delete', selectAll: 'Select All',
    view: 'View', reload: 'Reload', forceReload: 'Force Reload', toggleDevTools: 'Toggle Developer Tools',
    resetZoom: 'Reset Zoom', zoomIn: 'Zoom In', zoomOut: 'Zoom Out', toggleFullscreen: 'Toggle Fullscreen',
    window: 'Window', minimize: 'Minimize', close: 'Close',
    help: 'Help', about: 'About SkillSync', language: 'Language', zh: '简体中文', en: 'English'
  }
}

// 构建菜单模板
function buildMenu(lang: Language): Menu {
  const t = MENU_I18N[lang]
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: t.file,
      submenu: [
        {
          label: t.refresh,
          accelerator: 'CmdOrCtrl+R',
          click: () => mainWindow?.webContents.send('menu-action', 'refresh')
        },
        { type: 'separator' },
        {
          label: t.importConfig,
          click: () => mainWindow?.webContents.send('menu-action', 'import')
        },
        {
          label: t.exportConfig,
          click: () => mainWindow?.webContents.send('menu-action', 'export')
        },
        { type: 'separator' },
        { label: t.quit, role: 'quit' }
      ]
    },
    {
      label: t.edit,
      submenu: [
        { label: t.undo, role: 'undo' },
        { label: t.redo, role: 'redo' },
        { type: 'separator' },
        { label: t.cut, role: 'cut' },
        { label: t.copy, role: 'copy' },
        { label: t.paste, role: 'paste' },
        { label: t.pasteMatch, role: 'pasteAndMatchStyle' },
        { label: t.delete, role: 'delete' },
        { label: t.selectAll, role: 'selectAll' }
      ]
    },
    {
      label: t.view,
      submenu: [
        { label: t.reload, role: 'reload' },
        { label: t.forceReload, role: 'forceReload' },
        { label: t.toggleDevTools, role: 'toggleDevTools' },
        { type: 'separator' },
        { label: t.resetZoom, role: 'resetZoom' },
        { label: t.zoomIn, role: 'zoomIn' },
        { label: t.zoomOut, role: 'zoomOut' },
        { type: 'separator' },
        { label: t.toggleFullscreen, role: 'togglefullscreen' }
      ]
    },
    {
      label: t.window,
      submenu: [
        { label: t.minimize, role: 'minimize' },
        { label: t.close, role: 'close' }
      ]
    },
    {
      label: t.help,
      submenu: [
        {
          label: t.about,
          click: () => {
            dialog.showMessageBox(mainWindow!, {
              type: 'info',
              title: 'SkillSync',
              message: 'SkillSync',
              detail: lang === 'zh-CN'
                ? '本地 Skill 管理与跨 Agent 同步工具\n版本 1.0.0'
                : 'Local Skill manager & cross-agent sync tool\nVersion 1.0.0'
            })
          }
        },
        { type: 'separator' },
        {
          label: t.language,
          submenu: [
            { label: t.zh, click: () => changeLanguage('zh-CN') },
            { label: t.en, click: () => changeLanguage('en') }
          ]
        }
      ]
    }
  ]
  return Menu.buildFromTemplate(template)
}

// 确定启动时的语言：优先使用已保存偏好，否则跟随系统语言
function resolveStartupLanguage(): Language {
  const config = loadConfig()
  if (config.language === 'zh-CN' || config.language === 'en') {
    return config.language
  }
  const sysLocale = app.getLocale().toLowerCase()
  const lang: Language = sysLocale.startsWith('zh') ? 'zh-CN' : 'en'
  config.language = lang
  saveConfig(config)
  return lang
}

// 切换语言：持久化 + 重建菜单 + 通知渲染进程
function changeLanguage(lang: Language) {
  const config = loadConfig()
  config.language = lang
  saveConfig(config)
  currentLanguage = lang
  Menu.setApplicationMenu(buildMenu(lang))
  mainWindow?.webContents.send('language-changed', lang)
}

// 注册 IPC 处理器
function registerIpcHandlers() {
  // 获取配置
  ipcMain.handle('get-config', () => {
    return loadConfig()
  })

  // 保存配置
  ipcMain.handle('save-config', (_event, config: AppConfig) => {
    saveConfig(config)
    return { success: true }
  })

  // 获取扫描缓存
  ipcMain.handle('get-skills-cache', () => {
    return loadCache()
  })

  // 扫描所有 skills
  ipcMain.handle('scan-skills', () => {
    const config = loadConfig()
    const skills = scanAllSkills(config.agents)

    // 更新最后扫描时间
    config.lastScanTime = Date.now()
    saveConfig(config)

    // 保存缓存
    saveCache(skills)

    return skills
  })

  // 同步 skill
  ipcMain.handle('sync-skill', async (_event, skill: Skill, targetAgentId: string, force: boolean = false) => {
    const config = loadConfig()
    const targetAgent = config.agents.find(a => a.id === targetAgentId)
    if (!targetAgent) {
      return { success: false, error: '目标 Agent 不存在' }
    }

    if (force) {
      return forceSyncSkill(skill, targetAgent)
    } else {
      return syncSkill(skill, targetAgent)
    }
  })

  // 批量同步 skills
  ipcMain.handle('sync-skills-batch', async (_event, skills: Skill[], targetAgentIds: string[], force: boolean = false) => {
    const config = loadConfig()
    const results: Array<{ skillId: string; targetAgentId: string; success: boolean; conflict?: boolean; error?: string }> = []

    for (const skill of skills) {
      for (const targetAgentId of targetAgentIds) {
        const targetAgent = config.agents.find(a => a.id === targetAgentId)
        if (!targetAgent) {
          results.push({ skillId: skill.id, targetAgentId, success: false, error: '目标 Agent 不存在' })
          continue
        }

        if (force) {
          const result = await forceSyncSkill(skill, targetAgent)
          results.push({ skillId: skill.id, targetAgentId, ...result })
        } else {
          const result = await syncSkill(skill, targetAgent)
          results.push({ skillId: skill.id, targetAgentId, ...result })
        }
      }
    }

    return results
  })

  // 选择目录
  ipcMain.handle('select-directory', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openDirectory']
    })
    if (result.canceled) {
      return null
    }
    return result.filePaths[0]
  })

  // 打开 skill 目录
  ipcMain.handle('open-skill-path', (_event, fullPath: string) => {
    shell.openPath(fullPath)
  })

  // 获取当前语言
  ipcMain.handle('get-language', () => {
    return currentLanguage
  })

  // 设置语言
  ipcMain.handle('set-language', (_event, lang: Language) => {
    changeLanguage(lang)
    return { success: true }
  })

  // 导出配置
  ipcMain.handle('export-config', async () => {
    const result = await dialog.showSaveDialog(mainWindow!, {
      defaultPath: 'skill-sync-config.json',
      filters: [{ name: 'JSON', extensions: ['json'] }]
    })
    if (result.canceled || !result.filePath) {
      return null
    }
    const config = loadConfig()
    fs.writeFileSync(result.filePath, JSON.stringify(config, null, 2), 'utf-8')
    return result.filePath
  })

  // 导入配置
  ipcMain.handle('import-config', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      filters: [{ name: 'JSON', extensions: ['json'] }],
      properties: ['openFile']
    })
    if (result.canceled || !result.filePaths[0]) {
      return null
    }
    try {
      const data = fs.readFileSync(result.filePaths[0], 'utf-8')
      const importedConfig = JSON.parse(data) as AppConfig
      saveConfig(importedConfig)
      return importedConfig
    } catch (error) {
      return { error: String(error) }
    }
  })
}

// App 生命周期
app.whenReady().then(() => {
  log.info('App starting...')
  currentLanguage = resolveStartupLanguage()
  registerIpcHandlers()
  createWindow()
  // 设置多语言菜单
  Menu.setApplicationMenu(buildMenu(currentLanguage))

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
