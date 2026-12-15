import request from '@/utils/http'
import { uploadFileToStorage } from '@/utils/chunkUpload'

/**
 * 系统配置管理接口（sys_config 全量 key）
 * 对接 /api/admin/config/**
 */

/** 配置项列表（value 敏感字段已脱敏） */
export function fetchConfigList(keyword?: string) {
  return request.get<Api.SystemManage.SystemConfigItem[]>({
    url: '/api/admin/config/list',
    params: keyword ? { keyword } : {}
  })
}

/** 更新单个配置项（configKey 必须已存在；脱敏占位不允许回传） */
export function updateConfig(data: Api.SystemManage.SystemConfigUpdateBody) {
  return request.put<boolean>({
    url: '/api/admin/config',
    data,
    showSuccessMessage: true
  })
}

/** 批量更新配置项（key 不存在则自动新增；脱敏占位不允许回传） */
export function batchUpdateConfig(items: Api.SystemManage.SystemConfigUpdateBody[]) {
  return request.put<boolean>({
    url: '/api/admin/config/batch',
    data: { items },
    showSuccessMessage: true
  })
}

/** 上传网站 Logo：直传对象存储后按 key 绑定到 site.logo */
export function uploadSiteLogo(file: Blob, fileName = 'site-logo.png') {
  return uploadFileToStorage(file, { fileName, bizType: 'site-logo' }).then((key) =>
    request.post<{ key: string; url: string }>({
      url: `/api/admin/config/site-logo/key?key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(fileName)}`
    })
  )
}
