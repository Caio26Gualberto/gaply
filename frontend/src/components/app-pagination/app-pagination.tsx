import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { AppSelect } from '../app-select'
import { Button } from '../ui/button'
import { pageSizeOptions } from './page-size'

type AppPaginationProps = {
  page: number
  totalPages: number
  totalCount: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
}

const SIBLINGS = 1

function pageWindow(page: number, totalPages: number): (number | 'gap-start' | 'gap-end')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const start = Math.max(2, page - SIBLINGS)
  const end = Math.min(totalPages - 1, page + SIBLINGS)
  const middle = Array.from({ length: end - start + 1 }, (_, index) => start + index)

  return [
    1,
    ...(start > 2 ? (['gap-start'] as const) : []),
    ...middle,
    ...(end < totalPages - 1 ? (['gap-end'] as const) : []),
    totalPages,
  ]
}

export function AppPagination({
  page,
  totalPages,
  totalCount,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: AppPaginationProps) {
  const { t } = useTranslation()

  if (totalCount === 0) return null

  const first = (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, totalCount)

  return (
    <div className="flex flex-wrap items-center justify-center gap-4 border-t px-4 py-3 md:justify-between">
      <div className="flex items-center gap-2 md:min-w-0 md:flex-1">
        {onPageSizeChange && (
          <>
            <span className="text-sm text-muted-foreground">{t('pagination.perPage')}</span>
            <AppSelect
              size="sm"
              className="w-20"
              ariaLabel={t('pagination.perPage')}
              options={pageSizeOptions.map((option) => ({ value: String(option), label: String(option) }))}
              value={String(pageSize)}
              onChange={(value) => value && onPageSizeChange(Number(value))}
            />
          </>
        )}
      </div>

      <nav className="flex items-center gap-1" aria-label={t('pagination.label')}>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label={t('pagination.previous')}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft />
        </Button>

        {pageWindow(page, totalPages).map((entry) =>
          typeof entry === 'number' ? (
            <Button
              key={entry}
              type="button"
              variant={entry === page ? 'default' : 'outline'}
              size="icon-sm"
              aria-current={entry === page ? 'page' : undefined}
              onClick={() => onPageChange(entry)}
            >
              {entry}
            </Button>
          ) : (
            <span key={entry} className="px-1 text-sm text-muted-foreground" aria-hidden="true">
              …
            </span>
          ),
        )}

        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label={t('pagination.next')}
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight />
        </Button>
      </nav>

      <span className="text-center text-sm text-muted-foreground md:min-w-0 md:flex-1 md:text-right">
        {t('pagination.range', { first, last, total: totalCount })}
      </span>
    </div>
  )
}
