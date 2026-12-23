import { AppRouteRecord } from '@/types/router'

/**
 * 商品编辑页（隐藏菜单，作为商品管理的子路由注册，避免与 /product 顶级路径冲突）
 *
 * - 不同商品（/product/edit/1、/product/edit/2）可同时开多个页签共存（页签按 path 去重优先）；
 * - /product/edit/new 为新建态，创建成功后 replace 为真实 id；
 * - keepAlive 缓存按 route.path 区分实例，切换页签时表单状态互不干扰；
 * - 注意：本页组件名（ProductEditPage）故意与路由名不同，避免关闭页签时
 *   KeepAlive 按组件名排除导致其他共存编辑页签的缓存被清除。
 */
export const productEditRoute: AppRouteRecord = {
  path: 'edit/:id',
  name: 'ProductEdit',
  component: '/product/edit',
  meta: {
    title: 'menus.product.edit',
    isHide: true,
    multiTab: true,
    keepAlive: true
  }
}

/** 商品详情独立页面（由列表详情入口跳转，按商品 id 多开页签） */
export const productDetailRoute: AppRouteRecord = {
  path: 'detail/:id',
  name: 'ProductDetail',
  component: '/product/list/modules/product-detail',
  meta: {
    title: 'menus.product.detail',
    isHide: true,
    multiTab: true,
    keepAlive: false
  }
}

/**
 * 商品管理（顶级菜单）：商品列表 + 品牌管理 + 隐藏的编辑页
 */
export const productRoutes: AppRouteRecord = {
  path: '/product',
  name: 'Product',
  component: '/index/index',
  meta: {
    title: 'menus.product.title',
    icon: 'ri:shopping-bag-line'
  },
  children: [
    {
      path: 'list',
      name: 'ProductList',
      component: '/product/list',
      meta: {
        title: 'menus.product.list',
        icon: 'ri:list-check',
        keepAlive: true
      }
    },
    {
      path: 'pdd-product',
      name: 'ProductPddProduct',
      component: '/product/pdd-product',
      meta: {
        title: 'menus.product.pddProduct',
        icon: 'ri:shopping-cart-2-line',
        keepAlive: true
      }
    },
    {
      path: 'clearance',
      name: 'ProductClearance',
      component: '/product/clearance',
      meta: {
        title: 'menus.product.clearance',
        icon: 'ri:archive-line',
        keepAlive: true
      }
    },
    {
      path: 'clearance/:id',
      name: 'ProductClearanceDetail',
      component: '/product/clearance/detail',
      meta: {
        title: 'menus.product.clearanceDetail',
        isHide: true,
        multiTab: true,
        keepAlive: false
      }
    },
    {
      path: 'qualification',
      name: 'ProductQualification',
      component: '/product/qualification',
      meta: {
        title: 'menus.product.qualification',
        icon: 'ri:file-chart-line',
        keepAlive: true
      }
    },
    {
      path: 'brand',
      name: 'ProductBrand',
      component: '/product/brand',
      meta: {
        title: 'menus.product.brand',
        icon: 'ri:price-tag-3-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'price-plan',
      name: 'ProductPricePlan',
      component: '/product/price-plan',
      meta: {
        title: 'menus.product.pricePlan',
        icon: 'ri:vip-line',
        keepAlive: true
      }
    },
    {
      path: 'style-duplicate',
      name: 'ProductStyleDuplicate',
      component: '/product/style-duplicate',
      meta: {
        title: 'menus.product.styleDuplicate',
        icon: 'ri:git-merge-line',
        keepAlive: true
      }
    },
    productEditRoute,
    productDetailRoute
  ]
}
