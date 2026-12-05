import request from '@/utils/http'

/** MCP 接入信息（服务端生成接入地址，后台只读展示） */
export interface McpToolItem {
  name: string
  description: string
}

export interface McpInfo {
  url: string
  authHeader: string
  protocolVersion: string
  tools: McpToolItem[]
}

/** MCP 访问令牌（完整令牌只在创建时返回一次） */
export interface McpTokenItem {
  id: number
  name: string
  tokenPrefix: string
  ownerName?: string | null
  createTime?: string | null
  lastUsedTime?: string | null
}

export interface CreatedMcpToken {
  token: string
  item: McpTokenItem
}

export function fetchMcpInfo() {
  return request.get<McpInfo>({
    url: '/api/admin/mcp/info'
  })
}

export function fetchMcpTokens() {
  return request.get<McpTokenItem[]>({
    url: '/api/admin/mcp/tokens'
  })
}

export function createMcpToken(name: string) {
  return request.post<CreatedMcpToken>({
    url: '/api/admin/mcp/tokens',
    data: { name }
  })
}

export function deleteMcpToken(id: number) {
  return request.del<boolean>({
    url: `/api/admin/mcp/tokens/${id}`
  })
}
