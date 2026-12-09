import { fetchScriptDetail } from '@/api/automation'

export interface ScriptInputDef {
  key: string
  label?: string
  type?: 'text' | 'number' | 'date'
  default?: any
  placeholder?: string
}

export function parseInputDefs(json?: string | null): ScriptInputDef[] {
  if (!json) return []
  try {
    const parsed = JSON.parse(json)
    return Array.isArray(parsed)
      ? parsed.filter((d) => d && typeof d.key === 'string' && d.key.trim())
      : []
  } catch {
    return []
  }
}

/** 节点筛选条件里使用了「运行时输入」但没在「运行参数」里声明时，也能补出来 */
export function collectFlowInputKeys(flowJson?: string | null): string[] {
  if (!flowJson) return []
  const keys: string[] = []
  try {
    const flow = JSON.parse(flowJson)
    const nodes = Array.isArray(flow?.nodes) ? flow.nodes : []
    for (const node of nodes) {
      const conditions = [
        ...(Array.isArray(node?.config?.filters) ? node.config.filters : []),
        ...(Array.isArray(node?.config?.filterGroups)
          ? node.config.filterGroups.flatMap((g: any) => (Array.isArray(g?.conditions) ? g.conditions : []))
          : [])
      ]
      for (const c of conditions) {
        if (c?.mode === 'input' && typeof c.inputKey === 'string' && c.inputKey.trim()) {
          keys.push(c.inputKey.trim())
        }
      }
    }
  } catch {
    /* 流程 JSON 损坏时按无参数处理 */
  }
  return keys
}

export function collectJsParamKeys(code?: string | null): string[] {
  if (!code) return []
  const keys: string[] = []
  const re = /params\.([A-Za-z_$][\w$]*)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(code))) keys.push(m[1])
  return keys
}

/**
 * 根据脚本定义推导运行参数：
 * 1. inputsJson 中声明的参数（含显示名/类型/默认值）
 * 2. 流程筛选条件中引用的运行时输入
 * 3. JS 脚本中 params.xxx 引用的参数
 */
export async function deriveScriptInputs(
  scriptId: number,
  fallbackInputsJson?: string | null
): Promise<ScriptInputDef[]> {
  const declared = parseInputDefs(fallbackInputsJson)
  const used: string[] = []
  if (scriptId) {
    try {
      const detail = await fetchScriptDetail(scriptId)
      declared.splice(0, declared.length, ...parseInputDefs(detail.inputsJson))
      used.push(...collectFlowInputKeys(detail.flowJson))
      if (detail.scriptType === 'JS') used.push(...collectJsParamKeys(detail.jsCode))
    } catch {
      /* 详情读取失败时使用传入的声明 */
    }
  }
  const merged = new Map<string, ScriptInputDef>()
  declared.forEach((d) => merged.set(d.key, d))
  used.forEach((key) => {
    if (!merged.has(key)) merged.set(key, { key, label: key, type: 'text' })
  })
  return [...merged.values()]
}
