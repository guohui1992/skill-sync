// scripts/package.js - 将 win-unpacked 目录打包为 zip 分发包
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')

const rootDir = path.join(__dirname, '..')
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf-8'))
const version = pkg.version || '1.0.0'

const sevenZip = path.join(rootDir, 'node_modules', '7zip-bin', 'win', 'x64', '7za.exe')
const unpackedDir = path.join(rootDir, 'release', 'win-unpacked')
const zipPath = path.join(rootDir, 'release', `SkillSync-${version}-win-x64.zip`)

console.log('Creating zip package...')
execSync(`"${sevenZip}" a -tzip "${zipPath}" "${unpackedDir}\\*"`, { stdio: 'inherit' })
console.log(`Done: ${zipPath}`)
