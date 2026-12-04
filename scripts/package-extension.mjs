import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const manifest = JSON.parse(readFileSync(join(dist, 'manifest.json'), 'utf8'))
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
if (manifest.version !== pkg.version || manifest.manifest_version !== 3) throw new Error('Build version must match package.json and use Manifest V3.')
if (manifest.oauth2) throw new Error('This release policy describes email-only identity. Review disclosures before packaging an OAuth build.')
const allowedPermissions = ['storage', 'identity', 'identity.email', 'favicon']
const allowedOptionalPermissions = ['geolocation']
const allowedHosts = ['https://news.google.com/*', 'https://feeds.feedburner.com/*', 'https://feeds.bbci.co.uk/*']
if (JSON.stringify([...manifest.permissions].sort()) !== JSON.stringify(allowedPermissions.sort()) || JSON.stringify([...manifest.host_permissions].sort()) !== JSON.stringify(allowedHosts.sort())) throw new Error('Release permissions changed. Review store disclosures first.')
if (JSON.stringify([...(manifest.optional_permissions ?? [])].sort()) !== JSON.stringify(allowedOptionalPermissions.sort())) throw new Error('Optional permissions changed. Review location disclosures first.')
const files = readdirSync(dist, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name).slice(dist.length + 1).replaceAll('\\', '/')).sort()
if (files.some(file => /(^|\/)(\.env|node_modules|\.git|tests|artifacts)|\.(map|pem|key|ts|tsx)$/i.test(file))) throw new Error('Unexpected development or sensitive file in dist.')
for (const required of ['index.html', 'privacy.html', 'THIRD_PARTY_NOTICES.txt', 'WEATHER_SOURCES.txt', ...Object.values(manifest.icons)]) if (!existsSync(join(dist, required))) throw new Error(`Missing release file: ${required}`)
if (manifest.chrome_url_overrides?.newtab !== 'index.html') throw new Error('New-tab entry point is missing.')
const release = join(root, 'release')
mkdirSync(release, { recursive: true })
const zip = join(release, `teum-${manifest.version}.zip`)
rmSync(zip, { force: true })
execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-File', join(root, 'scripts/package-extension.ps1'), '-BuildDirectory', dist, '-ZipPath', zip], { stdio: 'inherit' })
const bytes = readFileSync(zip)
const report = {
  name: manifest.name, version: manifest.version, file: zip, bytes: bytes.length,
  sha256: createHash('sha256').update(bytes).digest('hex'), fileCount: files.length,
  permissions: manifest.permissions, optionalPermissions: manifest.optional_permissions, hostPermissions: manifest.host_permissions,
  oauthConfigured: false, storeStatus: 'not_uploaded',
  files: files.map(file => ({ path: file, sha256: createHash('sha256').update(readFileSync(join(dist, file))).digest('hex') })),
}
writeFileSync(join(release, 'package-report.json'), JSON.stringify(report, null, 2) + '\n')
writeFileSync(`${zip}.sha256`, `${report.sha256}  teum-${manifest.version}.zip\n`)
console.log(JSON.stringify({ file: zip, bytes: bytes.length, fileCount: files.length, sha256: report.sha256 }, null, 2))
