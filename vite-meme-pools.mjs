import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const VIRTUAL = '\0virtual:meme-pools'
// Folder names under public/memes/ — each pool = that folder + files at memes root
const GESTURE_KEYS = ['PEACE', 'FACEPALM', 'THUMBS_UP', 'PRAY']
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|svg|avif)$/i

function isImageName(name) {
  return !name.startsWith('.') && IMAGE_EXT.test(name)
}

function toUrl(relative) {
  return '/memes/' + relative.split(path.sep).join('/')
}

function listFilesInDir(dir) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return []
  const out = []
  for (const name of fs.readdirSync(dir)) {
    if (!isImageName(name)) continue
    const full = path.join(dir, name)
    if (fs.statSync(full).isFile()) out.push(name)
  }
  return out
}

function buildMemePools(rootDir) {
  const memes = path.join(rootDir, 'public', 'memes')
  const empty = Object.fromEntries(GESTURE_KEYS.map((k) => [k, []]))
  if (!fs.existsSync(memes)) {
    return empty
  }
  const rootImages = listFilesInDir(memes).map((name) => toUrl(name))
  const pools = { ...empty }
  for (const key of GESTURE_KEYS) {
    const sub = path.join(memes, key)
    const inSub = listFilesInDir(sub).map((name) => toUrl(path.join(key, name)))
    const merged = []
    for (const u of inSub) merged.push(u)
    for (const u of rootImages) {
      if (!merged.includes(u)) merged.push(u)
    }
    pools[key] = merged
  }
  return pools
}

export function memePoolsVitePlugin() {
  const rootDir = path.dirname(fileURLToPath(import.meta.url))
  return {
    name: 'meme-pools',
    resolveId(id) {
      if (id === 'virtual:meme-pools') return VIRTUAL
    },
    load(id) {
      if (id === VIRTUAL) {
        const pools = buildMemePools(rootDir)
        return `export const MEME_POOLS = ${JSON.stringify(pools)};`
      }
    },
    configureServer(server) {
      const memes = path.join(rootDir, 'public', 'memes')
      if (!fs.existsSync(memes)) {
        return
      }
      server.watcher.add(memes)
      const reload = (p) => {
        if (p && (p === memes || p.startsWith(memes + path.sep))) {
          const mod = server.moduleGraph.getModuleById(VIRTUAL)
          if (mod) server.moduleGraph.invalidateModule(mod)
          server.ws.send({ type: 'full-reload', path: '*' })
        }
      }
      server.watcher.on('add', reload)
      server.watcher.on('unlink', reload)
      server.watcher.on('change', reload)
    },
  }
}
