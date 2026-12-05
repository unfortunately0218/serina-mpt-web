type PdfjsModule = typeof import('pdfjs-dist')

let modulePromise: Promise<PdfjsModule> | null = null

/** 懒加载 pdf.js 并绑定本地 worker，避免列表首屏加载解析库 */
export const loadPdfjs = (): Promise<PdfjsModule> => {
  if (!modulePromise) {
    modulePromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?raw')
    ]).then(([pdfjs, workerSource]) => {
      // 部分部署环境把 .mjs 按 application/octet-stream 返回，模块 worker 会被浏览器拒绝；
      // 改为 Blob 方式加载，worker 源码随应用打包，不依赖服务器 MIME 配置
      const blob = new Blob([workerSource.default], { type: 'text/javascript' })
      pdfjs.GlobalWorkerOptions.workerSrc = URL.createObjectURL(blob)
      return pdfjs
    })
  }
  return modulePromise
}
