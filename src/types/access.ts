export interface AccessRoute {
  Key: string
  ServerKey: string
  Tag: string
  Protocol: string
  Enabled: boolean
  LocalID: number
}

export interface AccessCatalog {
  Version: number
  Servers: { Key: string; Name: string; Enabled: boolean }[]
  Routes: AccessRoute[]
  Selected: Record<number, string[]>
}

export function changeKeys(current: string[], action: string, keys: string[]) {
  if (action === 'add_inbounds') return [...new Set([...current, ...keys])]
  if (action === 'remove_inbounds') return current.filter(k => !keys.includes(k))
  return [...current]
}

export function previewKeys(previous: string[], selected: string[]) {
  return {
    added: selected.filter(k => !previous.includes(k)),
    kept: previous.filter(k => selected.includes(k)),
    removed: previous.filter(k => !selected.includes(k)),
  }
}
