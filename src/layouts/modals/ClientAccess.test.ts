import { mount, flushPromises } from '@vue/test-utils'
import { h, type FunctionalComponent } from 'vue'
import { expect, it, vi } from 'vitest'
import Client from './Client.vue'

const {get,save} = vi.hoisted(() => ({get:vi.fn(), save:vi.fn()}))
vi.mock('@/plugins/httputil', () => ({default:{get}}))
vi.mock('@/store/modules/data', () => ({default:() => ({
  inbounds: [{id:8,type:'vless',tls_id:1},{id:9,type:'hysteria2'},{id:10,type:'vless',tls_id:2}],
  tlsConfigs: [{id:1,server:{reality:{enabled:true}}},{id:2,server:{}}],
  loadClients: async (id:number) => ({id,name:'test',inbounds:[8,9],links:[]}),
  checkClientName: () => false, save
})}))
vi.mock('@/components/DateTime.vue', () => ({default:{template:'<span />'}}))
vi.mock('@/locales', () => ({locale:'zh-CN'}))

const content:FunctionalComponent = (_, {slots}) => h('div',slots.default?.())
const tags = 'alert btn card card-actions card-text card-title chip col combobox container dialog divider icon progress-linear row select skeleton-loader spacer switch tab table tabs text-field tooltip window window-item'
async function openEditor(){
  const w=mount(Client,{
    props:{visible:false,id:1,groups:[],inboundTags:[]},
    global:{
      mocks:{$t:(key:string)=>key},
      directives:{tooltip:()=>{}},
      components:{
        ...Object.fromEntries(tags.split(' ').map(n=>['v-'+n,content])),
        'v-select':{props:['modelValue','label','items'],emits:['update:modelValue'],
          template:'<select multiple :aria-label="label" :value="modelValue" @change="$emit(&quot;update:modelValue&quot;, Array.from($event.target.selectedOptions, o => Number(o.value)))"><option v-for="i in items" :value="i.value">{{ i.title }}</option></select>'}
      }
    }
  })
  await w.setProps({visible:true})
  await flushPromises()
  return w
}

it('sends only the changed grant when editing an existing client', async () => {
  get.mockResolvedValueOnce({success:true,obj:{nodes:[
    {ID:3,Generation:7,Spec:{Name:'NTT',Enabled:true,RealityClients:[1],HYClients:[2]}}
  ]}})
  save.mockResolvedValueOnce(true)
  const w=await openEditor()
  const nodes=w.get('[aria-label="远程节点"]')
  expect(nodes.text()).toContain('NTT · Reality')
  await nodes.setValue([])
  await w.vm.saveChanges()
  expect(save).toHaveBeenCalledWith('clients','edit',{id:1,remoteOnly:true,remoteAccess:[{id:3,generation:7,reality:false}]})
  w.unmount()
})

it('grants both inbound protocols to a new node without expanding existing access',async()=>{
  get.mockResolvedValueOnce({success:true,obj:{nodes:[
    {ID:3,Generation:7,Spec:{Name:'NTT',Enabled:true,RealityClients:[1]}},
    {ID:4,Generation:8,Spec:{Name:'HK',Enabled:true}}
  ]}})
  save.mockResolvedValueOnce(true)
  const w=await openEditor()
  await w.get('[aria-label="远程节点"]').setValue(['3','4'])
  await w.vm.saveChanges()
  expect(save).toHaveBeenLastCalledWith('clients','edit',{id:1,remoteOnly:true,remoteAccess:[{id:4,generation:8,reality:true,hy2:true}]})
  w.unmount()
})

it('updates selected nodes when protocols change and excludes plain VLESS',async()=>{
  get.mockResolvedValueOnce({success:true,obj:{nodes:[
    {ID:3,Generation:7,Spec:{Name:'NTT',Enabled:true,RealityClients:[1],HYClients:[1]}}
  ]}})
  const w=await openEditor()
  w.vm.clientInbounds=[9,10]
  expect(w.vm.effectiveGrants[0]).toMatchObject({reality:false,hy2:true})
  w.vm.clientInbounds=[]
  expect(w.vm.effectiveGrants[0]).toMatchObject({reality:false,hy2:false})
  expect(w.vm.nodeHint).toContain('取消')
  w.unmount()
})

it('selects enabled nodes and preserves existing disabled selections',async()=>{
  get.mockResolvedValueOnce({success:true,obj:{nodes:[
    {ID:1,Generation:1,Spec:{Name:'NTT',Enabled:true}},
    {ID:2,Generation:1,Spec:{Name:'HK',Enabled:false,HYClients:[1]}},
    {ID:3,Generation:1,Spec:{Name:'JP',Enabled:false}}
  ]}})
  const w=await openEditor()
  w.vm.setAllNodes()
  expect(w.vm.selectedNodes).toEqual([1,2])
  w.unmount()
})

it('does not submit empty permissions if node loading fails',async()=>{
  save.mockClear()
  get.mockResolvedValueOnce({success:false})
  const w=await openEditor()
  await w.vm.saveChanges()
  expect(save).not.toHaveBeenCalled()
  w.unmount()
})
