/**
 * Windowing defaults for the app's vertical lists (FlatList / SectionList):
 * a first screen's worth of rows, small batches and a 9-screen window, so
 * long histories don't mount every row on mid-range Android. Media feeds
 * keep their own tighter settings (explore, profile, stories).
 */
export const LIST_PERF = {
  initialNumToRender: 8,
  maxToRenderPerBatch: 8,
  updateCellsBatchingPeriod: 50,
  windowSize: 9,
} as const;

/** Two-column grids count rows, not cells. */
export const GRID_PERF = {
  initialNumToRender: 4,
  maxToRenderPerBatch: 4,
  updateCellsBatchingPeriod: 50,
  windowSize: 7,
} as const;
