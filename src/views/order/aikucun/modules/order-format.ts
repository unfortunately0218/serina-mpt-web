import { AIKUCUN_ORDER_STATUS_MAP, type AikucunOrder } from '@/api/aikucun-order'

type Translate = (key: string, named?: Record<string, unknown>) => string

const ORDER_STATUS_LABEL_KEYS: Record<number, string> = {
  1: 'statusPendingShip',
  2: 'statusShipped',
  3: 'statusCancelled'
}

const ITEM_STATUS_LABEL_KEYS: Record<number, string> = {
  1: 'statusPendingShip',
  2: 'statusShipped',
  6: 'itemUserCancelled',
  7: 'itemSystemCancelled',
  21: 'itemPartialShipped'
}

export const orderStatusMeta = (t: Translate, status?: number) => {
  const meta = AIKUCUN_ORDER_STATUS_MAP[status ?? -1]
  if (!meta || status == null) {
    return {
      label: status != null ? t('page.orderAikucun.unknownStatus', { status }) : '-',
      tag: 'info' as const
    }
  }
  return { label: t(`page.orderAikucun.${ORDER_STATUS_LABEL_KEYS[status]}`), tag: meta.tag }
}

export const itemStatusLabel = (t: Translate, status?: number | null) => {
  if (status == null) return '-'
  const labelKey = ITEM_STATUS_LABEL_KEYS[status]
  return labelKey
    ? t(`page.orderAikucun.${labelKey}`)
    : t('page.orderAikucun.unknownStatus', { status })
}

export const itemStatusTag = (status?: number | null) => {
  if (status === 2) return 'success'
  if (status === 21) return 'primary'
  if (status === 6 || status === 7) return 'info'
  return 'warning'
}

export const formatOrderDateTime = (v?: string | null) =>
  v ? v.replace('T', ' ').slice(0, 19) : '-'

export const receiverName = (o: AikucunOrder) => o.receiverNameMask || o.receiverName || '-'

export const receiverMobile = (o: AikucunOrder) => o.receiverMobileMask || o.receiverMobile || '-'

export const regionText = (o: AikucunOrder) =>
  [o.receiverProvince, o.receiverCity, o.receiverDistrict].filter(Boolean).join(' ') || '-'

export const receiverAddress = (o: AikucunOrder) => {
  const detailText = o.receiverDetailAddressMask || o.receiverDetailAddress || ''
  return [regionText(o), detailText].filter((v) => v && v !== '-').join(' ') || '-'
}
