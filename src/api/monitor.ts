import request from '@/utils/http'

/**
 * 服务监控 API（对应后端 /api/monitor）
 *
 * 与 service-monitoring 监控端共用同一套接口：概览、JVM、系统、线程、HTTP、数据源、Redis、日志。
 * Redis 额外提供键值对扫描接口，用于查看全部键的类型 / TTL / 值。
 */

// ====================== 类型定义 ======================

export interface MonitorAppInfo {
  name: string
  version: string
  profile: string
  port: number
  pid: number
  startTime: string
  uptimeSeconds: number
  workingDir: string
  javaVersion: string
  jvmName: string
  jvmVendor: string
  jvmArgs: string[]
}

export interface MonitorOsInfo {
  name: string
  version: string
  arch: string
  hostname: string
  timezone: string
  availableProcessors: number
  systemLoadAverage: number
  user: string
  encoding: string
}

export interface MonitorCpu {
  systemCpuLoad: number
  processCpuLoad: number
  processCpuTimeMs: number
  cores: number
  systemLoadAverage: number
}

export interface MonitorMemory {
  total: number
  free: number
  used: number
  usagePercent: number
  swapTotal: number
  swapFree: number
  swapUsed: number
  virtualMemoryCommitted: number
}

export interface MonitorDisk {
  path: string
  total: number
  free: number
  usable: number
  used: number
  usagePercent: number
  type: string
}

export interface MonitorJvmSummary {
  heapUsed: number
  heapCommitted: number
  heapMax: number
  heapUsagePercent: number
  nonHeapUsed: number
  nonHeapCommitted: number
  nonHeapMax: number
  threadCount: number
  peakThreadCount: number
  daemonThreadCount: number
  loadedClassCount: number
  totalLoadedClassCount: number
  unloadedClassCount: number
  gcCount: number
  gcTimeMs: number
  pendingFinalizationCount: number
  uptimeSeconds: number
  startTime: string
}

export interface MonitorDatasourceSummary {
  available: boolean
  poolName: string | null
  active: number | null
  idle: number | null
  max: number | null
  waiting: number | null
  usagePercent: number | null
  pingMs: number | null
  error: string | null
}

export interface MonitorRedisSummary {
  available: boolean
  usedMemoryHuman: string | null
  usedMemory: number | null
  maxMemoryHuman: string | null
  connectedClients: number | null
  opsPerSec: number | null
  hitRate: number | null
  pingMs: number | null
  dbSize: number | null
  error: string | null
}

export interface MonitorHttpSummary {
  totalRequests: number
  clientErrors: number
  serverErrors: number
  errorRate: number
  inFlight: number
  avgDurationMs: number
  maxDurationMs: number
  qps: number
  requestsPerMinute: number
}

export interface MonitorHealth {
  status: 'UP' | 'WARN' | 'DOWN' | string
  issues: string[]
}

export interface MonitorOverview {
  timestamp: number
  app: MonitorAppInfo
  os: MonitorOsInfo
  cpu: MonitorCpu
  memory: MonitorMemory
  jvm: MonitorJvmSummary
  disks: MonitorDisk[]
  datasource: MonitorDatasourceSummary
  redis: MonitorRedisSummary
  http: MonitorHttpSummary
  health: MonitorHealth
}

export interface MonitorMemoryPool {
  name: string
  type: string
  used: number
  committed: number
  max: number
  init: number
  peakUsed: number
  usagePercent: number
}

export interface MonitorGc {
  name: string
  count: number
  timeMs: number
}

export interface MonitorBufferPool {
  name: string
  count: number
  capacity: number
  used: number
  usagePercent: number
}

export interface MonitorJvmDetail {
  summary: MonitorJvmSummary
  memoryPools: MonitorMemoryPool[]
  gc: MonitorGc[]
  bufferPools: MonitorBufferPool[]
  runtime: MonitorAppInfo
}

export interface MonitorThreadState {
  state: string
  count: number
}

export interface MonitorThreadItem {
  id: number
  name: string
  state: string
  daemon: boolean
  priority: number
  cpuMs: number
  blockedCount: number
  waitedCount: number
  lockName: string | null
  lockOwnerName: string | null
  stackTop: string | null
  stack: string[] | null
}

export interface MonitorThreadDetail {
  summary: { total: number; peak: number; daemon: number; deadlocked: number }
  states: MonitorThreadState[]
  threads: MonitorThreadItem[]
  deadlocks: MonitorThreadItem[]
  timestamp: number
}

export interface MonitorEndpointStat {
  path: string
  method: string
  count: number
  errorCount: number
  avgMs: number
  maxMs: number
  p95Ms: number
  lastMs: number
  lastStatus: number
  lastTime: number
}

export interface MonitorRequestRecord {
  time: number
  method: string
  path: string
  status: number
  durationMs: number
  ip: string
  traceId: string
}

export interface MonitorHttpDetail {
  summary: MonitorHttpSummary
  statusDistribution: Array<{ status: string; count: number }>
  methodDistribution: Array<{ method: string; count: number }>
  endpoints: MonitorEndpointStat[]
  timeline: Array<{ minute: string; count: number; errorCount: number; avgMs: number }>
  recent: MonitorRequestRecord[]
  slowest: MonitorRequestRecord[]
  startedAt: number
}

export interface MonitorPoolStat {
  name: string
  active: number
  idle: number
  max: number
  minIdle: number
  waiting: number
  usagePercent: number
  created: number
  destroyed: number
  connectCount: number
  connectErrorCount: number
  closeCount: number
  errorCount: number
}

export interface MonitorDatabaseInfo {
  product: string
  version: string
  driver: string
  url: string
  database: string | null
  pingMs: number
}

export interface MonitorMysqlStatus {
  threadsConnected: number | null
  threadsRunning: number | null
  questions: number | null
  qps: number | null
  slowQueries: number | null
  uptimeSeconds: number | null
  maxUsedConnections: number | null
  abortedConnects: number | null
  comSelect: number | null
  comInsert: number | null
  comUpdate: number | null
  comDelete: number | null
}

export interface MonitorTableStat {
  name: string
  rows: number
  dataMb: number
  indexMb: number
  totalMb: number
}

export interface MonitorDataSourceDetail {
  available: boolean
  error: string | null
  pool: MonitorPoolStat | null
  database: MonitorDatabaseInfo | null
  mysql: MonitorMysqlStatus | null
  tables: MonitorTableStat[]
  latencyHistory: Array<{ time: number; ms: number }>
}

export interface MonitorRedisDetail {
  available: boolean
  error: string | null
  pingMs: number | null
  dbSize: number | null
  hitRate: number | null
  sections: Record<string, Record<string, string>>
  latencyHistory: Array<{ time: number; ms: number }>
}

/** Redis 单键键值对详情 */
export interface MonitorRedisKey {
  key: string
  /** string / hash / list / set / zset / stream / none */
  type: string
  /** -1 永不过期，-2 键不存在 */
  ttlSeconds: number
  /** 集合类为元素数量，string 为字符长度 */
  elements: number | null
  value: string
  truncated: boolean
}

export interface MonitorRedisKeys {
  dbSize: number | null
  pattern: string
  scanned: number
  matched: number
  truncated: boolean
  keys: MonitorRedisKey[]
  error: string | null
}

export interface MonitorLogFile {
  name: string
  size: number
  lastModified: number
}

export interface MonitorLogPage {
  basePath: string
  file: string | null
  files: MonitorLogFile[]
  lines: string[]
  matched: number
  truncated: boolean
  error: string | null
  missing: boolean
}

// ====================== 接口 ======================

/** 总览：应用 / 系统 / CPU / 内存 / JVM / 磁盘 / 数据源 / Redis / HTTP / 健康 */
export function fetchMonitorOverview() {
  return request.get<MonitorOverview>({ url: '/api/monitor/overview' })
}

/** JVM 明细：内存池、GC、BufferPool */
export function fetchMonitorJvm() {
  return request.get<MonitorJvmDetail>({ url: '/api/monitor/jvm' })
}

/** 系统明细：OS、CPU、内存、磁盘、系统属性 */
export function fetchMonitorSystem() {
  return request.get<{
    os: MonitorOsInfo
    cpu: MonitorCpu
    memory: MonitorMemory
    disks: MonitorDisk[]
    app: MonitorAppInfo
    systemProperties: Record<string, string>
    environment: Record<string, string>
    jvmFlags: string[]
    classPathEntries: number
    startCommand: string
  }>({ url: '/api/monitor/system' })
}

/** 线程明细 */
export function fetchMonitorThreads(limit = 200) {
  return request.get<MonitorThreadDetail>({ url: '/api/monitor/threads', params: { limit } })
}

/** HTTP 接口统计 */
export function fetchMonitorHttp(top = 30) {
  return request.get<MonitorHttpDetail>({ url: '/api/monitor/http', params: { top } })
}

/** 数据源明细：连接池、MySQL 状态、表大小 */
export function fetchMonitorDatasource() {
  return request.get<MonitorDataSourceDetail>({ url: '/api/monitor/datasource' })
}

/** Redis 运行状态：info 分段与延迟趋势 */
export function fetchMonitorRedis() {
  return request.get<MonitorRedisDetail>({ url: '/api/monitor/redis' })
}

/** Redis 键值对详情（SCAN，pattern 支持通配符，单次最多 1000 个键） */
export function fetchMonitorRedisKeys(pattern = '*', limit = 200) {
  return request.get<MonitorRedisKeys>({
    url: '/api/monitor/redis/keys',
    params: { pattern, limit }
  })
}

/** 日志分页读取 */
export function fetchMonitorLogs(params: {
  file?: string
  lines?: number
  level?: string
  keyword?: string
}) {
  return request.get<MonitorLogPage>({ url: '/api/monitor/logs', params })
}

/** 下载日志文件（带鉴权头，返回原始 Blob） */
export function downloadMonitorLog(file: string) {
  return request.getBlob({ url: '/api/monitor/logs/download', params: { file } })
}
