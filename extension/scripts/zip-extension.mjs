import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const extensionRoot = path.resolve(here, '..')
// Run from the frontend package: output goes to frontend/public so the site
// can serve the archive. In Docker, WORKDIR is also the frontend root.
const outputArg = process.argv[2] || 'public/dayflow-focus-blocker.zip'
const outputPath = path.resolve(process.cwd(), outputArg)

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let index = 0; index < 256; index += 1) {
    let value = index
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    }
    table[index] = value >>> 0
  }
  return table
})()

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function collectFiles(directory, prefix = '') {
  const entries = []

  for (const name of readdirSync(directory).sort()) {
    if (
      name === 'tests' ||
      name === 'scripts' ||
      name === '__MACOSX' ||
      name.startsWith('.') ||
      /\.(zip|xpi)$/i.test(name)
    ) {
      continue
    }
    const absolute = path.join(directory, name)
    const relative = prefix ? `${prefix}/${name}` : name
    const stats = statSync(absolute)

    if (stats.isDirectory()) {
      entries.push(...collectFiles(absolute, relative))
    } else if (stats.isFile()) {
      entries.push({ name: relative, data: readFileSync(absolute) })
    }
  }

  return entries
}

function dosDateTime() {
  // Fixed timestamp keeps the archive reproducible (2026-01-01 00:00).
  const year = 2026
  const month = 1
  const day = 1
  const time = 0
  const date = ((year - 1980) << 9) | (month << 5) | day
  return { time, date }
}

function buildZip(files) {
  const chunks = []
  const centralDirectory = []
  let offset = 0
  const { time, date } = dosDateTime()

  for (const file of files) {
    const name = Buffer.from(file.name, 'utf8')
    const data = file.data
    const checksum = crc32(data)

    const localHeader = Buffer.alloc(30)
    localHeader.writeUInt32LE(0x04034b50, 0)
    localHeader.writeUInt16LE(20, 4)
    localHeader.writeUInt16LE(0x0800, 6)
    localHeader.writeUInt16LE(0, 8)
    localHeader.writeUInt16LE(time, 10)
    localHeader.writeUInt16LE(date, 12)
    localHeader.writeUInt32LE(checksum, 14)
    localHeader.writeUInt32LE(data.length, 18)
    localHeader.writeUInt32LE(data.length, 22)
    localHeader.writeUInt16LE(name.length, 26)
    localHeader.writeUInt16LE(0, 28)

    chunks.push(localHeader, name, data)

    const centralHeader = Buffer.alloc(46)
    centralHeader.writeUInt32LE(0x02014b50, 0)
    centralHeader.writeUInt16LE(20, 4)
    centralHeader.writeUInt16LE(20, 6)
    centralHeader.writeUInt16LE(0x0800, 8)
    centralHeader.writeUInt16LE(0, 10)
    centralHeader.writeUInt16LE(time, 12)
    centralHeader.writeUInt16LE(date, 14)
    centralHeader.writeUInt32LE(checksum, 16)
    centralHeader.writeUInt32LE(data.length, 20)
    centralHeader.writeUInt32LE(data.length, 24)
    centralHeader.writeUInt16LE(name.length, 28)
    centralHeader.writeUInt16LE(0, 30)
    centralHeader.writeUInt16LE(0, 32)
    centralHeader.writeUInt16LE(0, 34)
    centralHeader.writeUInt16LE(0, 36)
    centralHeader.writeUInt32LE(0, 38)
    centralHeader.writeUInt32LE(offset, 42)

    centralDirectory.push(centralHeader, name)
    offset += localHeader.length + name.length + data.length
  }

  const centralSize = centralDirectory.reduce((total, chunk) => total + chunk.length, 0)
  const endRecord = Buffer.alloc(22)
  endRecord.writeUInt32LE(0x06054b50, 0)
  endRecord.writeUInt16LE(0, 4)
  endRecord.writeUInt16LE(0, 6)
  endRecord.writeUInt16LE(files.length, 8)
  endRecord.writeUInt16LE(files.length, 10)
  endRecord.writeUInt32LE(centralSize, 12)
  endRecord.writeUInt32LE(offset, 16)
  endRecord.writeUInt16LE(0, 20)

  return Buffer.concat([...chunks, ...centralDirectory, endRecord])
}

const files = collectFiles(extensionRoot)

if (!files.some((file) => file.name === 'manifest.json')) {
  throw new Error('manifest.json must be at the root of the extension archive')
}

if (
  files.some((file) =>
    file.name.split('/').some((part) => part.startsWith('.') || part === '__MACOSX'),
  )
) {
  throw new Error('Hidden files and __MACOSX entries are not allowed in the extension archive')
}

const archive = buildZip(files)

mkdirSync(path.dirname(outputPath), { recursive: true })
writeFileSync(outputPath, archive)

console.log(`Packed ${files.length} files into ${outputPath} (${archive.length} bytes)`)
