import { nextTick, onActivated, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/**
 * 按表格在视口中的位置计算 max-height，使分页器与页面底部始终可见。
 * 适用于搜索栏 + 表格 + 分页器的常规列表页。
 */
export function useTableAutoHeight(
  wrapperRef: Ref<HTMLElement | undefined>,
  options: { bottomOffset?: number; minHeight?: number } = {}
) {
  const { bottomOffset = 92, minHeight = 220 } = options
  const maxHeight = ref<number>()

  let frame = 0

  const update = () => {
    const el = wrapperRef.value
    if (!el) return
    // 表格卡片进入全屏后按全屏容器计算，退出后回到页面容器口径
    const fullscreen = el.closest('.el-full-screen') as HTMLElement | null
    if (fullscreen) {
      const fsRect = fullscreen.getBoundingClientRect()
      const elRect = el.getBoundingClientRect()
      const top = elRect.top - fsRect.top
      maxHeight.value = Math.max(
        Math.floor(fullscreen.clientHeight - top - bottomOffset),
        minHeight
      )
      return
    }
    // 新壳层以 .shell-content__inner 作为唯一滚动容器；按容器坐标计算，
    // 避免页面滚动后表格高度漂移，也避免再叠加 window 滚动量。
    const inner = el.closest('.shell-content__inner') as HTMLElement | null
    if (inner) {
      const innerRect = inner.getBoundingClientRect()
      const elRect = el.getBoundingClientRect()
      const top = elRect.top - innerRect.top + inner.scrollTop
      maxHeight.value = Math.max(
        Math.floor(inner.clientHeight - top - bottomOffset),
        minHeight
      )
      return
    }

    const scrollEl = document.getElementById('app-main')
    const scrolled =
      scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight
        ? scrollEl.scrollTop
        : window.scrollY
    const top = el.getBoundingClientRect().top + scrolled
    // 底部栏固定在视口底部，需从可用高度中扣除，否则页面会多出 34px 溢出滚动条
    const footerHeight =
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--site-footer-height')
      ) || 0
    maxHeight.value = Math.max(
      Math.floor(window.innerHeight - top - bottomOffset - footerHeight),
      minHeight
    )
  }

  const schedule = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(update)
  }

  onMounted(() => {
    nextTick(schedule)
  })

  onActivated(() => {
    nextTick(schedule)
  })

  window.addEventListener('resize', schedule)

  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', schedule)
  })

  return { maxHeight, recompute: schedule }
}
