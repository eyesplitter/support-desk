import type { DefaultCellComponentProps } from 'payload'

import { Pill } from '@payloadcms/ui'
import React from 'react'

/**
 * List cell for the calculated `overdue` field. Only overdue tickets get a
 * badge, so they stand out when scanning the column.
 */
export const OverdueCell: React.FC<DefaultCellComponentProps> = ({ cellData }) =>
  cellData ? (
    <Pill pillStyle="error" size="small">
      Overdue
    </Pill>
  ) : (
    <span aria-label="Not overdue">—</span>
  )
