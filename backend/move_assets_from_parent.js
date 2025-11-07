import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const src = path.resolve(__dirname, '..', '..', 'frontend', 'public', 'assets')
const dest = path.resolve(__dirname, '..', 'frontend', 'public', 'assets')

console.log('source:', src)
console.log('dest:', dest)

if (!fs.existsSync(src)) {
    console.log('Source folder does not exist, nothing to move.')
    process.exit(0)
}
if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true })

const files = fs.readdirSync(src)
let moved = 0
for (const f of files) {
    const from = path.join(src, f)
    const to = path.join(dest, f)
    try {
        // only move files (not directories)
        if (fs.statSync(from).isFile()) {
            fs.renameSync(from, to)
            console.log('Moved', f)
            moved++
        }
    } catch (e) {
        console.warn('Failed to move', f, e.message)
    }
}
console.log(`Done. moved ${moved} files.`)
process.exit(0)
