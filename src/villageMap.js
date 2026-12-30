// Terrain symbols are the single source for the village layout.
export const villageRows = [
  'pgttggttg',
  'pgcggiggg',
  'ppppppppp',
  'gggwpgggg',
  'gcggpggsg',
  'ttggppptt'
]

export const villageTiles = {
  p: { kind: 'path', label: 'Path', icon: '', walkable: true },
  g: { kind: 'grass', label: 'Grass', icon: '', walkable: true },
  t: { kind: 'tree', label: 'Tree', icon: '🌳', walkable: false },
  c: { kind: 'building', label: 'Cottage', icon: '🏠', walkable: false },
  i: { kind: 'building', label: 'Inn', icon: '🏡', walkable: false },
  w: { kind: 'well', label: 'Village well', icon: '⛲', walkable: false },
  s: { kind: 'building', label: 'Workshop', icon: '🛖', walkable: false }
}

export function villageTileAt(x, y) {
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y) || x < 0 || y < 0) return null
  return villageTiles[villageRows[y]?.[x]] ?? null
}

export function villageDisplayPosition(position) {
  return villageTileAt(position?.x, position?.y)?.walkable ? position : { x: 0, y: 0 }
}
