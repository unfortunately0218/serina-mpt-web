/**
 * 检查 src 下每个 .vue 组件的行数，超过阈值的直接列出并以非 0 退出。
 *
 * 约定：单个 Vue 组件不超过 600 行；超限时按「模板拆子组件 / 逻辑抽 composable /
 * 样式抽同级 .scss」拆分，公共片段放到 src/components/business 下复用。
 *
 * 用法：
 *   node scripts/check-vue-size.mjs          # 只检查
 *   node scripts/check-vue-size.mjs --warn   # 只提示，不阻断
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOT = new URL('../src', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const LIMIT = 600
const WARN_ONLY = process.argv.includes('--warn')

const walk = (dir) => {
  const out = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    const stat = statSync(full)
    if (stat.isDirectory()) out.push(...walk(full))
    else if (name.endsWith('.vue')) out.push(full)
  }
  return out
}

const files = walk(ROOT)
  .map((file) => ({
    file: relative(ROOT, file).replace(/\\/g, '/'),
    lines: readFileSync(file, 'utf8').split(/\r?\n/).length
  }))
  .sort((a, b) => b.lines - a.lines)

const over = files.filter((item) => item.lines > LIMIT)

console.log(`检查 ${files.length} 个 .vue 组件，上限 ${LIMIT} 行`)
if (!over.length) {
  console.log('全部通过')
  process.exit(0)
}

console.log(`\n超限 ${over.length} 个：`)
for (const item of over) console.log(`  ${String(item.lines).padStart(5)}  ${item.file}`)

process.exit(WARN_ONLY ? 0 : 1)
