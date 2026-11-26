import { isValidElement } from 'react'
import type { ReactNode } from 'react'

import { saveBlob } from '../../api/save-blob'
import i18n from '../../i18n'

export type ExportCell = string | number | Date | null | undefined

export type ExportColumn<T> = {
  header: string
  value: (row: T, index: number) => ExportCell
}

export function nodeToText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return ''

  if (typeof node === 'string' || typeof node === 'number') return String(node)

  if (Array.isArray(node)) {
    return node.reduce<string>((acc, child) => {
      const text = nodeToText(child)
      if (!text) return acc

      const needsSpace = acc.length > 0 && isValidElement(child) && !/\s$/.test(acc)

      return acc + (needsSpace ? ' ' : '') + text
    }, '')
  }

  if (isValidElement(node)) {
    const props = node.props as { children?: ReactNode; label?: ReactNode }

    if (props.children != null) return nodeToText(props.children)
    if (props.label != null) return nodeToText(props.label)
  }

  return ''
}

const csvSeparator = ';'
const utf8Bom = '﻿'

function formatCsvCell(value: ExportCell): string {
  if (value == null) return ''

  if (value instanceof Date) {
    return value.toLocaleString(i18n.language, { dateStyle: 'short', timeStyle: 'short' })
  }

  if (typeof value === 'number') {
    return String(value).replace('.', ',')
  }

  const text = String(value)

  return /["\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function exportToCsv<T>(fileName: string, columns: ExportColumn<T>[], rows: T[]) {
  const lines = [
    columns.map((column) => formatCsvCell(column.header)).join(csvSeparator),
    ...rows.map((row, index) =>
      columns.map((column) => formatCsvCell(column.value(row, index))).join(csvSeparator),
    ),
  ]

  saveBlob(new Blob([utf8Bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), `${fileName}.csv`)
}

export async function exportToXlsx<T>(fileName: string, columns: ExportColumn<T>[], rows: T[]) {
  const ExcelJS = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet(i18n.t('table.export.sheetName'))

  sheet.columns = columns.map((column) => ({
    header: column.header,
    key: column.header,
    width: Math.min(Math.max(column.header.length + 6, 14), 48),
  }))

  rows.forEach((row, index) => {
    sheet.addRow(columns.map((column) => column.value(row, index) ?? ''))
  })

  const header = sheet.getRow(1)
  header.font = { bold: true }
  header.alignment = { vertical: 'middle' }
  sheet.views = [{ state: 'frozen', ySplit: 1 }]
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } }

  const buffer = await workbook.xlsx.writeBuffer()

  saveBlob(
    new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `${fileName}.xlsx`,
  )
}
