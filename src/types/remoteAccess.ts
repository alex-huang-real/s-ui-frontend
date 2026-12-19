export interface AssignmentNode {
  ID: number
  Generation: number
  Spec: {
    Name: string
    Enabled: boolean
    RealityClients: number[]
    HYClients: number[]
  }
}

export function grantsFor(nodes: AssignmentNode[], id: number) {
  return nodes.map(({ ID, Generation, Spec }) => {
    const reality = id > 0 && (Spec.RealityClients ?? []).includes(id)
    const hy2 = id > 0 && (Spec.HYClients ?? []).includes(id)
    return { id: ID, generation: Generation, name: Spec.Name, enabled: Spec.Enabled,
      reality, hy2, initial: { reality, hy2 } }
  })
}

export type GrantRow = ReturnType<typeof grantsFor>[number]

export function changedGrants(rows: GrantRow[]) {
  return rows.filter(r => r.reality !== r.initial.reality || r.hy2 !== r.initial.hy2)
    .map(({id, generation, reality, hy2, initial}) => ({
      id, generation,
      ...(reality !== initial.reality ? { reality } : {}),
      ...(hy2 !== initial.hy2 ? { hy2 } : {}),
    }))
}
