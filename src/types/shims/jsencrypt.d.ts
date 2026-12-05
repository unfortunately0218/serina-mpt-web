/**
 * jsencrypt 类型声明（依赖未自带类型，且 @types/jsencrypt 受 pnpm 策略暂不可装）
 */
declare module 'jsencrypt' {
  export default class JSEncrypt {
    constructor(options?: { default_key_size?: number })
    setPublicKey(key: string): void
    setPrivateKey(key: string): void
    encrypt(data: string): string | false
    decrypt(data: string): string | false
  }
}
