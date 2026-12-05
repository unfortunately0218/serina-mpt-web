/**
 * Element Plus 全局默认行为
 *
 * 编辑类弹窗统一要求：禁止点击遮罩层关闭、禁止 ESC 关闭。
 * 这里直接改写组件 props 默认值，业务页面无需逐个声明；
 * 如果个别页面显式传入 true，仍以页面声明为准（目前项目中没有这种用法）。
 */
import { ElDialog, ElDrawer } from 'element-plus'

type PropDefinition = { default?: unknown; [key: string]: unknown }
type PropsDefinition = Record<string, PropDefinition>

const disableMaskAndEscape = (name: string, props: PropsDefinition) => {
  const closeOnClickModal = props.closeOnClickModal
  const closeOnPressEscape = props.closeOnPressEscape
  if (closeOnClickModal) props.closeOnClickModal = { ...closeOnClickModal, default: false }
  if (closeOnPressEscape) props.closeOnPressEscape = { ...closeOnPressEscape, default: false }
  // 保证读取一次，避免 tree-shaking 判定为未使用
  void name
}

disableMaskAndEscape('ElDialog', ElDialog.props as PropsDefinition)
disableMaskAndEscape('ElDrawer', ElDrawer.props as PropsDefinition)
