import * as migration_20261216_060654_initial from './20261216_060654_initial';

export const migrations = [
  {
    up: migration_20261216_060654_initial.up,
    down: migration_20261216_060654_initial.down,
    name: '20261216_060654_initial'
  },
];
