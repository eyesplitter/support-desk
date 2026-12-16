import * as migration_20261216_060654_initial from './20261216_060654_initial';
import * as migration_20261216_070011_attachment_storage_columns from './20261216_070011_attachment_storage_columns';

export const migrations = [
  {
    up: migration_20261216_060654_initial.up,
    down: migration_20261216_060654_initial.down,
    name: '20261216_060654_initial',
  },
  {
    up: migration_20261216_070011_attachment_storage_columns.up,
    down: migration_20261216_070011_attachment_storage_columns.down,
    name: '20261216_070011_attachment_storage_columns'
  },
];
