import { AppRouteRecord } from '@/types/router'

/**
 * 自动化流程：脚本库、定时任务、公共脚本库、运行记录 + 隐藏的流程设计器
 */
export const automationDesignerRoute: AppRouteRecord = {
  path: 'designer/:id',
  name: 'AutomationDesigner',
  component: '/automation/designer/index',
  meta: {
    title: 'menus.automation.designer',
    isHide: true,
    multiTab: true,
    keepAlive: true,
    fillHeight: true
  }
}

export const automationRoutes: AppRouteRecord = {
  path: '/automation',
  name: 'Automation',
  component: '/index/index',
  meta: {
    title: 'menus.automation.title',
    icon: 'ri:magic-line'
  },
  children: [
    {
      path: 'script',
      name: 'AutomationScript',
      component: '/automation/script/index',
      meta: {
        title: 'menus.automation.script',
        icon: 'ri:file-code-line',
        keepAlive: true,
        fillHeight: true
      }
    },
    {
      path: 'schedule',
      name: 'AutomationSchedule',
      component: '/automation/schedule/index',
      meta: {
        title: 'menus.automation.schedule',
        icon: 'ri:time-line',
        keepAlive: true,
        fillHeight: true
      }
    },
    {
      path: 'public',
      name: 'AutomationPublic',
      component: '/automation/public/index',
      meta: {
        title: 'menus.automation.public',
        icon: 'ri:global-line',
        keepAlive: true,
        fillHeight: true
      }
    },
    {
      path: 'log',
      name: 'AutomationLog',
      component: '/automation/log/index',
      meta: {
        title: 'menus.automation.log',
        icon: 'ri:history-line',
        keepAlive: true,
        fillHeight: true
      }
    },
    automationDesignerRoute
  ]
}
