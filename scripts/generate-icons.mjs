import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const APPLE_ICON_PATH = path.join(ROOT_DIR, 'src', 'app', 'apple-icon.png')
const PUBLIC_ICONS_DIR = path.join(ROOT_DIR, 'public', 'icons')

const EMERALD = '#059669'

function buildSvg({ size, rx, innerTransform = '' }) {
  const innerGroup = innerTransform
    ? `<g transform="${innerTransform}">`
    : '<g>'

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
  <rect width="64" height="64" rx="${rx}" fill="${EMERALD}" />
  ${innerGroup}
    <path
      d="M17 30L32 17L47 30"
      stroke="#FFFFFF"
      stroke-width="4.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <rect x="20" y="36" width="10" height="11" rx="3" fill="#FFFFFF" />
    <rect x="34" y="36" width="10" height="11" rx="3" fill="#A7F3D0" />
  </g>
</svg>`
}

async function generatePng({ outputPath, size, rx, opaque, innerTransform }) {
  const svg = buildSvg({ size, rx, innerTransform })
  let pipeline = sharp(Buffer.from(svg)).resize(size, size)

  if (opaque) {
    pipeline = pipeline.flatten({ background: EMERALD })
  }

  await pipeline.png({ compressionLevel: 9 }).toFile(outputPath)
  console.log(`Generated ${path.relative(ROOT_DIR, outputPath)} (${size}x${size})`)
}

async function main() {
  mkdirSync(PUBLIC_ICONS_DIR, { recursive: true })

  await Promise.all([
    generatePng({
      outputPath: APPLE_ICON_PATH,
      size: 180,
      rx: 0,
      opaque: true,
    }),
    generatePng({
      outputPath: path.join(PUBLIC_ICONS_DIR, 'icon-192.png'),
      size: 192,
      rx: 16,
      opaque: false,
    }),
    generatePng({
      outputPath: path.join(PUBLIC_ICONS_DIR, 'icon-512.png'),
      size: 512,
      rx: 16,
      opaque: false,
    }),
    generatePng({
      outputPath: path.join(PUBLIC_ICONS_DIR, 'icon-512-maskable.png'),
      size: 512,
      rx: 0,
      opaque: true,
      innerTransform: 'translate(32 32) scale(0.88) translate(-32 -32)',
    }),
  ])
}

main().catch((error) => {
  console.error('Failed to generate icons:', error)
  process.exit(1)
})
