import { describe, expect, it } from 'vitest'
import { changedGrants, grantsFor } from './remoteAccess'

const nodes = [
  {ID:1, Generation:4, Spec:{Name:'NTT',Enabled:true,RealityClients:[1],HYClients:[1,2]}},
  {ID:2, Generation:6, Spec:{Name:'test',Enabled:false,RealityClients:[2],HYClients:[]}},
]
describe('remote user access', () => {
  it('reflects existing permissions without saving unchanged nodes', () => {
    const rows = grantsFor(nodes, 2)
    expect(rows.map(r=>[r.reality,r.hy2])).toEqual([[false,true],[true,false]])
    expect(changedGrants(rows)).toEqual([])
  })
  it('submits only changed protocols for the current user', () => {
    const rows = grantsFor(nodes,1)
    rows[0].hy2 = false
    expect(changedGrants(rows)).toEqual([{id:1,generation:4,hy2:false}])
    rows[0].hy2 = true
    expect(changedGrants(rows)).toEqual([])
  })
  it('does not inherit another client’s permissions on creation', () => {
    const rows = grantsFor(nodes,0)
    expect(rows.every(r => !r.reality && !r.hy2)).toBe(true)
    rows[1].reality = true
    expect(changedGrants(rows)).toEqual([{id:2,generation:6,reality:true}])
  })
})
