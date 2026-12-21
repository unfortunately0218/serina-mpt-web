/**
 * API 接口类型定义模块
 *
 * 提供所有后端接口的类型定义
 *
 * ## 主要功能
 *
 * - 通用类型（分页参数、响应结构等）
 * - 认证类型（登录、用户信息等）
 * - 系统管理类型（用户、角色等）
 * - 全局命名空间声明
 *
 * ## 使用场景
 *
 * - API 请求参数类型约束
 * - API 响应数据类型定义
 * - 接口文档类型同步
 *
 * ## 注意事项
 *
 * - 在 .vue 文件使用需要在 eslint.config.mjs 中配置 globals: { Api: 'readonly' }
 * - 使用全局命名空间，无需导入即可使用
 *
 * ## 使用方式
 *
 * ```typescript
 * const params: Api.Auth.LoginParams = { userName: 'admin', password: '123456' }
 * const response: Api.Auth.UserInfo = await fetchUserInfo()
 * ```
 *
 * @module types/api/api
 * @author Art Design Pro Team
 */

declare namespace Api {
  /** 通用类型 */
  namespace Common {
    /** 分页参数 */
    interface PaginationParams {
      /** 当前页码 */
      current: number
      /** 每页条数 */
      size: number
      /** 总条数 */
      total: number
    }

    /** 通用搜索参数 */
    type CommonSearchParams = Pick<PaginationParams, 'current' | 'size'>

    /** 分页响应基础结构 */
    interface PaginatedResponse<T = any> {
      records: T[]
      current: number
      size: number
      total: number
    }

    /** 启用状态 */
    type EnableStatus = '1' | '2'
  }

  /** 认证类型 */
  namespace Auth {
    /** 密码登录请求体（RSA+AES 加密后） */
    interface LoginByPasswordParams {
      account: string
      password: string
      rsaKey: string
      encryptAesKey: string
    }

    /** 登录返回的双令牌 */
    interface LoginToken {
      refreshToken: string
      expireAt: number
      accessToken: string
      accessExpireAt: number
      backendTag?: boolean
    }

    /** 验证码登录复用的加密上下文（发送与登录共用同一把 RSA 公钥 / AES 密钥） */
    interface LoginCipher {
      rsaKey: string
      encryptAesKey: string
      encrypt: (data: string) => string
    }

    /** 发送验证码响应 */
    interface SendCodeResult {
      verifyId: string
      devCode?: string | null
      expireSeconds: number
      resendIntervalSeconds: number
    }

    /** 登录页能力开关：验证码登录是否就绪 */
    interface LoginCapabilities {
      codeLoginEnabled: boolean
      smsEnabled: boolean
      emailEnabled: boolean
    }

    /** 快速入口应用项（site.fastEnter JSON） */
    interface SiteFastEnterApplication {
      name: string
      description: string
      icon: string
      iconColor: string
      enabled?: boolean
      order?: number
      routeName?: string
      link?: string
    }

    /** 快速入口链接项（site.fastEnter JSON） */
    interface SiteFastEnterQuickLink {
      name: string
      icon?: string
      iconColor?: string
      enabled?: boolean
      order?: number
      routeName?: string
      link?: string
    }

    /** 快速入口配置（site.fastEnter JSON） */
    interface SiteFastEnterConfig {
      minWidth?: number
      applications: SiteFastEnterApplication[]
      quickLinks: SiteFastEnterQuickLink[]
    }

    /** 站点公开信息（无需登录） */
    interface SiteInfo {
      /** 网站标题，未配置时为 MPT */
      title: string
      /** 网站 Logo 地址，未配置时为 null */
      logoUrl: string | null
      /** 网站备案号，未配置时为空串 */
      icp: string
      /** 公安备案号，未配置时为空串 */
      policeRecord?: string
      /** 底部展示的作者，未配置时为空串 */
      author: string
      /** 后端版本号，未取到时为空串 */
      backendVersion: string
      /** 版权信息（中文），支持 {year} / {title} 占位符 */
      copyrightZh?: string
      /** 版权信息（英文），支持 {year} / {title} 占位符 */
      copyrightEn?: string
      /** 快速入口配置，未配置时为 null（前端回退内置默认值） */
      fastEnter?: SiteFastEnterConfig | null
    }

    /** 更新当前用户资料（仅昵称，手机/邮箱走安全换绑流程） */
    interface ProfileUpdateParams {
      nickname?: string
    }

    /** 用户信息 */
    interface UserInfo {
      roles: string[]
      /** 当前用户有效身份等级（多角色取最高权限，0 最高；无角色为 9999） */
      roleLevel?: number
      /** 当前用户拥有的权限码（sys_permission.code） */
      permissions?: string[]
      /** 当前用户被授权的菜单路径（sys_permission.path） */
      menuPaths?: string[]
      /** 当前账号个人隐藏的菜单路径 */
      hiddenMenuPaths?: string[]
      userId: number
      userName: string
      nickname?: string
      phone?: string
      email: string
      avatar?: string
      /** 1-启用 0-停用 */
      enabled?: number
      createTime?: string
      updateTime?: string
    }
  }

  /** 系统管理类型 */
  namespace SystemManage {
    /** 用户列表 */
    type UserList = Api.Common.PaginatedResponse<UserListItem>

    /** 用户列表项 */
    interface UserListItem {
      id: number
      avatar: string
      status: string
      userName: string
      userGender: string
      nickName: string
      userPhone: string
      userEmail: string
      userRoles: string[]
      createBy: string
      createTime: string
      updateBy: string
      updateTime: string
    }

    /** 用户搜索参数 */
    type UserSearchParams = Partial<
      Pick<UserListItem, 'id' | 'userName' | 'userGender' | 'userPhone' | 'userEmail' | 'status'> &
        Api.Common.CommonSearchParams
    >

    /** 角色列表 */
    type RoleList = Api.Common.PaginatedResponse<RoleListItem>

    /** 角色列表项 */
    interface RoleListItem {
      roleId: number
      roleName: string
      roleCode: string
      description: string
      enabled: boolean
      createTime: string
    }

    /** 角色搜索参数 */
    type RoleSearchParams = Partial<
      Pick<RoleListItem, 'roleId' | 'roleName' | 'roleCode' | 'description' | 'enabled'> &
        Api.Common.CommonSearchParams & {
          startTime: string | null
          endTime: string | null
        }
    >

    // ==================== 后台用户/角色（对接 /api/user、/api/role） ====================

    /** 后台用户列表项（GET /api/user/page 的 records） */
    interface UserPageItem {
      id: number
      /** 用户名 */
      username: string
      /** 昵称 */
      nickname: string | null
      /** 手机号 */
      phone: string | null
      /** 邮箱 */
      email: string | null
      /** 启用状态：1 启用 / 0 停用 */
      enabled: number
      /** 创建时间 */
      createTime: string
      /** 角色码列表 */
      roles: string[]
      /** 有效身份等级（多角色取最高权限，0 最高） */
      roleLevel: number
      /** 绑定店铺代称 */
      shopAlias: string
      /** 已绑定店铺展示名 */
      boundShops: string[]
    }

    /** 后台用户分页结果（MyBatis Page） */
    type UserPageResult = Api.Common.PaginatedResponse<UserPageItem>

    /** 后台用户分页查询参数 */
    interface UserPageParams {
      pageNum: number
      pageSize: number
      /** 用户名（模糊） */
      username?: string
      /** 手机号（模糊） */
      phone?: string
      /** 启用状态：1 启用 / 0 停用 */
      enabled?: number
    }

    /** 后台用户详情（GET /api/user/{id}） */
    interface UserDetail {
      id: number
      username: string
      nickname: string | null
      phone: string | null
      email: string | null
      enabled: number
      createTime: string
      updateTime: string
      roles: string[]
      /** 角色 id 列表 */
      roleIds: number[]
      /** 角色码列表 */
      roleCodes: string[]
      /** 有效身份等级（多角色取最高权限，0 最高） */
      roleLevel: number
    }

    /** 新增用户请求体（POST /api/user） */
    interface UserCreateBody {
      username: string
      password: string
      nickname?: string
      phone?: string
      email?: string
      enabled: number
      roleIds: number[]
    }

    /** 编辑用户请求体（PUT /api/user/{id}，不含用户名/密码/角色） */
    interface UserUpdateBody {
      nickname?: string
      phone?: string
      email?: string
      enabled: number
    }

    /** 角色项（GET /api/role/list 与 GET /api/role/page 的 records） */
    interface RoleItem {
      id: number
      roleName: string
      roleCode: string
      /** 身份等级：0 最高，数字越大权限越小 */
      roleLevel: number
      description: string | null
    }

    /** 角色分页结果（MyBatis Page） */
    type RolePageResult = Api.Common.PaginatedResponse<RoleItem>

    /** 角色分页查询参数 */
    interface RolePageParams {
      pageNum: number
      pageSize: number
      roleName?: string
      roleCode?: string
    }

    /** 新增/编辑角色请求体（POST/PUT /api/role） */
    interface RoleSaveBody {
      roleName: string
      roleCode: string
      /** 身份等级：0 最高，数字越大权限越小 */
      roleLevel?: number
      description?: string
    }

    /** 权限树节点（GET /api/role/permissions/tree） */
    interface PermissionTreeNode {
      id: number
      parentId: number
      name: string
      code: string
      type: number | null
      path: string | null
      status: number
      children: PermissionTreeNode[]
    }

    /** 系统配置项（GET /api/admin/config/list） */
    interface SystemConfigItem {
      id: number
      configKey: string
      /** 敏感字段为脱敏占位（含 ****） */
      configValue: string | null
      remark: string | null
      updateTime: string | null
    }

    /** 更新配置项请求体（PUT /api/admin/config） */
    interface SystemConfigUpdateBody {
      configKey: string
      configValue: string
    }

    /** 批量更新配置项请求体（PUT /api/admin/config/batch） */
    interface SystemConfigBatchUpdateBody {
      items: SystemConfigUpdateBody[]
    }
  }
}
