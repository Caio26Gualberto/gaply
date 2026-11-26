import { Ellipsis, FileSpreadsheet, FileText, Loader2 } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '../../lib/utils'
import { AppIconButton } from '../app-button'
import { AppPagination } from '../app-pagination'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table'
import { exportToCsv, exportToXlsx, nodeToText } from './table-export'
import type { ExportCell, ExportColumn } from './table-export'

export type AppTableColumn<T> = {
  key: string
  header: string
  render: (row: T, index: number) => ReactNode
  width?: number | string
  align?: 'left' | 'center' | 'right'
  exportValue?: (row: T) => ExportCell
}

export type AppTablePagination = {
  page: number
  totalPages: number
  totalCount: number
  pageSize: number
  onChange: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
}

type AppTableProps<T> = {
  columns: AppTableColumn<T>[]
  rows: T[]
  rowKey: (row: T) => string | number
  loading?: boolean
  error?: string | null
  emptyMessage?: string
  pagination?: AppTablePagination
  onRowClick?: (row: T) => void
  minWidth?: number
  exportFileName?: string
}

const alignClassName = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
} as const

export function AppTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  error = null,
  emptyMessage,
  pagination,
  onRowClick,
  minWidth = 600,
  exportFileName,
}: AppTableProps<T>) {
  const { t } = useTranslation()
  const [exporting, setExporting] = useState(false)

  const exportColumns: ExportColumn<T>[] = columns
    .filter((column) => column.header !== '')
    .map((column) => ({
      header: column.header,
      value: column.exportValue ?? ((row: T, index: number) => nodeToText(column.render(row, index))),
    }))

  const canExport = exportFileName != null && exportColumns.length > 0

  async function handleExport(format: 'csv' | 'xlsx') {
    if (!canExport || exporting) return

    setExporting(true)
    try {
      if (format === 'csv') {
        exportToCsv(exportFileName, exportColumns, rows)
      } else {
        await exportToXlsx(exportFileName, exportColumns, rows)
      }
    } finally {
      setExporting(false)
    }
  }

  if (error) {
    return (
      <div role="alert" className="m-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {error}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        {t('table.loading')}
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-muted-foreground">
        {emptyMessage ?? t('table.empty')}
      </div>
    )
  }

  return (
    <div className="flex flex-col">
      {canExport && (
        <div className="flex justify-end px-3 pt-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <AppIconButton label={t('table.export.menu')} intent="ghost" loading={exporting}>
                <Ellipsis />
              </AppIconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{t('table.export.label')}</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => void handleExport('xlsx')}>
                <FileSpreadsheet />
                {t('table.export.excel')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void handleExport('csv')}>
                <FileText />
                {t('table.export.csv')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      <Table style={{ minWidth }}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((column) => (
              <TableHead
                key={column.key}
                style={{ width: column.width }}
                className={cn('px-4', column.align && alignClassName[column.align])}
              >
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => (
            <TableRow
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn(onRowClick ? 'cursor-pointer' : 'hover:bg-transparent')}
            >
              {columns.map((column) => (
                <TableCell
                  key={column.key}
                  className={cn('px-4 py-3', column.align && alignClassName[column.align])}
                >
                  {column.render(row, index)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {pagination && (
        <AppPagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalCount={pagination.totalCount}
          pageSize={pagination.pageSize}
          onPageChange={pagination.onChange}
          onPageSizeChange={pagination.onPageSizeChange}
        />
      )}
    </div>
  )
}
