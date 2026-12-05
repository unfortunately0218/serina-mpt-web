import request from '@/utils/http'
import CryptoJS from 'crypto-js'
import JSEncrypt from 'jsencrypt'

/**
 * 获取 RSA 公钥（裸 Base64，X.509）
 */
export function fetchLoginKey() {
  return request.get<string>({
    url: '/api/login/key',
    showErrorMessage: false
  })
}

/**
 * 登录页能力开关：短信/邮件验证码登录是否就绪。
 * 后台未配置任一渠道时，登录页不显示验证码登录入口。
 */
export function fetchLoginCapabilities() {
  return request.get<Api.Auth.LoginCapabilities>({
    url: '/api/login/capabilities',
    showErrorMessage: false
  })
}

/** 站点公开信息（备案号等，无需登录） */
export function fetchSiteInfo() {
  return request.get<Api.Auth.SiteInfo>({
    url: '/api/site/info',
    showErrorMessage: false
  })
}

/** 生成 16 位随机 ASCII AES 密钥 */
function generateAesKey(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let key = ''
  for (let i = 0; i < 16; i++) {
    key += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return key
}

/** 裸 Base64 公钥包成 PEM */
function toPem(publicKeyBase64: string): string {
  const body = publicKeyBase64.match(/.{1,64}/g)?.join('\n') ?? publicKeyBase64
  return `-----BEGIN PUBLIC KEY-----\n${body}\n-----END PUBLIC KEY-----`
}

/** RSA/ECB/PKCS1Padding 加密 */
function rsaEncrypt(pem: string, data: string): string {
  const encryptor = new JSEncrypt()
  encryptor.setPublicKey(pem)
  const result = encryptor.encrypt(data)
  if (!result) throw new Error('RSA 加密失败')
  return result
}

/** AES-128/ECB/PKCS7 加密 → Base64 */
function aesEncrypt(aesKey: string, data: string): string {
  const key = CryptoJS.enc.Utf8.parse(aesKey)
  const encrypted = CryptoJS.AES.encrypt(data, key, {
    mode: CryptoJS.mode.ECB,
    padding: CryptoJS.pad.Pkcs7
  })
  return encrypted.toString()
}

/**
 * 密码登录（RSA + AES 加密）
 * @param account 账号（明文）
 * @param password 密码（明文）
 */
export async function fetchLoginByPassword(account: string, password: string) {
  // 1. 获取 RSA 公钥
  const rsaKey = await fetchLoginKey()

  // 2. 随机 AES 密钥
  const aesKey = generateAesKey()

  // 3. RSA 加密 AES 密钥
  const encryptAesKey = rsaEncrypt(toPem(rsaKey), aesKey)

  // 4. AES 加密账号 / 密码
  const encryptedAccount = aesEncrypt(aesKey, account)
  const encryptedPassword = aesEncrypt(aesKey, password)

  // 5. 提交登录
  return request.post<Api.Auth.LoginToken>({
    url: '/api/login/pwd',
    data: {
      account: encryptedAccount,
      password: encryptedPassword,
      rsaKey,
      encryptAesKey
    }
  })
}

/**
 * 构建一次验证码登录流程共用的加密上下文。
 * 后端 send 不销毁 RSA 公钥，因此「发送验证码」与「验证码登录」复用同一把 rsaKey / aesKey。
 */
export async function createLoginCipher(): Promise<Api.Auth.LoginCipher> {
  const rsaKey = await fetchLoginKey()
  const aesKey = generateAesKey()
  const encryptAesKey = rsaEncrypt(toPem(rsaKey), aesKey)
  return {
    rsaKey,
    encryptAesKey,
    encrypt: (data: string) => aesEncrypt(aesKey, data)
  }
}

/**
 * 发送登录验证码
 * @param cipher 加密上下文（复用 createLoginCipher 的结果）
 * @param contact 手机号或邮箱（明文）
 */
export function fetchSendLoginCode(cipher: Api.Auth.LoginCipher, contact: string) {
  return request.post<Api.Auth.SendCodeResult>({
    url: '/api/login/code/send',
    data: {
      contactId: cipher.encrypt(contact.trim()),
      rsaKey: cipher.rsaKey,
      encryptAesKey: cipher.encryptAesKey
    }
  })
}

/**
 * 验证码登录
 * @param cipher 加密上下文（与发送时同一个）
 * @param verifyId 发送接口返回的 verifyId
 * @param code 用户输入的验证码（明文）
 */
export function fetchLoginByCode(cipher: Api.Auth.LoginCipher, verifyId: string, code: string) {
  return request.post<Api.Auth.LoginToken>({
    url: '/api/login/code',
    data: {
      id: cipher.encrypt(verifyId),
      code: cipher.encrypt(code.trim()),
      rsaKey: cipher.rsaKey,
      encryptAesKey: cipher.encryptAesKey
    }
  })
}

/**
 * 退出登录
 */
export function fetchLogout() {
  return request.get<boolean>({
    url: '/api/login/logout',
    showErrorMessage: false
  })
}

/**
 * 获取当前登录用户信息
 */
export function fetchGetUserInfo() {
  return request.get<Api.Auth.UserInfo>({
    url: '/api/profile/info'
  })
}

/**
 * 更新当前用户资料
 */
export function fetchUpdateProfile(params: Api.Auth.ProfileUpdateParams) {
  return request.put<boolean>({
    url: '/api/profile/update',
    data: params
  })
}
