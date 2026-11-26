import { Archive, Search, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Permissions } from '../../auth/permissions'
import { useCan } from '../../auth/use-can'
import { AppIconButton } from '../../components/app-button'
import { useAppConfirm } from '../../components/app-confirm-modal'
import { AppDateInput } from '../../components/app-date-input'
import { AppPageHeader } from '../../components/app-page-header'
import { AppSelect } from '../../components/app-select'
import { AppStatusBadge } from '../../components/app-status-badge'
import { AppTable } from '../../components/app-table'
import type { AppTableColumn } from '../../components/app-table'
import { Card } from '../../components/ui/card'
import { Input } from '../../components/ui/input'
import { useItemsPage } from './hooks/use-items-page'
import { ItemStatus, formatDate, formatDateTime, itemStatusLabel, itemStatusTone } from './item-status'
import type { ItemDto } from './services/items-service'

export function ItemsPage() {
  const { t } = useTranslation(['items', 'common'])
  const can = useCan()
  const confirm = useAppConfirm()
  const items = useItemsPage()

  const statusOptions = Object.values(ItemStatus).map((status) => ({
    value: String(status),
    label: itemStatusLabel(t, status),
  }))

  function handleArchive(item: ItemDto) {
    confirm({
      title: t('items:list.archiveTitle'),
      message: t('items:list.archiveMessage', { name: item.name }),
      onConfirm: () => void items.archive(item.id),
    })
  }

  function handleDelete(item: ItemDto) {
    confirm({
      title: t('items:list.deleteTitle'),
      message: t('items:list.deleteMessage', { name: item.name }),
      danger: true,
      onConfirm: () => void items.remove(item.id),
    })
  }

  const columns: AppTableColumn<ItemDto>[] = [
    {
      key: 'id',
      header: t('items:list.cols.id'),
      width: 72,
      render: (row) => <span>{row.id}</span>,
    },
    {
      key: 'name',
      header: t('items:list.cols.name'),
      render: (row) => (
        <div className="grid">
          <span className="font-semibold">{row.name}</span>
          {row.description && (
            <span className="line-clamp-1 text-xs text-muted-foreground">{row.description}</span>
          )}
        </div>
      ),
      exportValue: (row) => row.name,
    },
    {
      key: 'owner',
      header: t('items:list.cols.owner'),
      render: (row) => <span>{row.ownerName ?? row.userId}</span>,
    },
    {
      key: 'status',
      header: t('items:list.cols.status'),
      render: (row) => <AppStatusBadge label={itemStatusLabel(t, row.status)} tone={itemStatusTone(row.status)} />,
      exportValue: (row) => itemStatusLabel(t, row.status),
    },
    {
      key: 'expiresAt',
      header: t('items:list.cols.expiresAt'),
      render: (row) => <span className="text-muted-foreground">{formatDate(row.expiresAt)}</span>,
    },
    {
      key: 'createdAt',
      header: t('items:list.cols.createdAt'),
      render: (row) => <span className="text-muted-foreground">{formatDateTime(row.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-2">
          {can(Permissions.itemsEdit) && (
            <AppIconButton
              label={t('items:list.archive')}
              intent="neutral"
              disabled={items.busy || row.status === ItemStatus.archived}
              onClick={() => handleArchive(row)}
            >
              <Archive />
            </AppIconButton>
          )}
          {can(Permissions.itemsDelete) && (
            <AppIconButton
              label={t('items:list.delete')}
              intent="danger"
              disabled={items.busy}
              onClick={() => handleDelete(row)}
            >
              <Trash2 />
            </AppIconButton>
          )}
        </div>
      ),
    },
  ]

  return (
    <>
      <AppPageHeader title={t('items:list.title')} description={t('items:list.description')} />

      <Card className="mb-4 flex-row flex-wrap gap-3 p-4 shadow-none">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            aria-label={t('items:list.searchPlaceholder')}
            placeholder={t('items:list.searchPlaceholder')}
            value={items.search}
            onChange={(event) => items.changeSearch(event.currentTarget.value)}
          />
        </div>
        <AppSelect
          className="w-[180px]"
          placeholder={t('items:list.statusAll')}
          clearLabel={t('items:list.statusAll')}
          options={statusOptions}
          value={items.status == null ? null : String(items.status)}
          onChange={(value) => items.changeStatus(value == null ? null : Number(value))}
        />
        <AppDateInput
          className="w-[150px]"
          placeholder={t('items:list.from')}
          value={items.from}
          onChange={items.changeFrom}
        />
        <AppDateInput
          className="w-[150px]"
          placeholder={t('items:list.to')}
          value={items.to}
          onChange={items.changeTo}
        />
      </Card>

      <Card className="gap-0 overflow-hidden p-0 shadow-none">
        <AppTable
          exportFileName="items"
          columns={columns}
          rows={items.items}
          rowKey={(row) => row.id}
          loading={items.loading}
          pagination={{
            page: items.page,
            totalPages: items.totalPages,
            totalCount: items.totalCount,
            pageSize: items.pageSize,
            onChange: items.setPage,
            onPageSizeChange: items.changePageSize,
          }}
        />
      </Card>
    </>
  )
}
