import { mount, flushPromises } from '@vue/test-utils'
import { h, type FunctionalComponent } from 'vue'
import { expect, it, vi } from 'vitest'
import Client from './Client.vue'

const {get,save} = vi.hoisted(() => ({get:vi.fn(), save:vi.fn()}))
vi.mock('@/plugins/httputil', () => ({default:{get}}))
vi.mock('@/store/modules/data', () => ({default:() => ({
  loadClients: async (id:number) => ({id,name:'test',inbounds:[8],links:[]}),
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
        'v-checkbox-btn':{props:['modelValue'],emits:['update:modelValue'],
          template:'<input type="checkbox" :checked="modelValue" @change="$emit(\'update:modelValue\', !modelValue)" />'}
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
  const check=w.get<HTMLInputElement>('[aria-label="NTT Reality"]')
  expect(check.element.checked).toBe(true)
  expect(w.get<HTMLInputElement>('[aria-label="NTT Hysteria2"]').element.checked).toBe(false)
  await check.setValue(false)
  await w.vm.saveChanges()
  expect(save).toHaveBeenCalledWith('clients','edit',{id:1,remoteOnly:true,remoteAccess:[{id:3,generation:7,reality:false}]})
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
