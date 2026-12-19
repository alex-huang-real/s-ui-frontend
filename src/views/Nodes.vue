<template>
  <v-container class="py-6">
    <div class="d-flex align-center flex-wrap ga-3 mb-5">
      <h2>{{ $t('pages.nodes') }}</h2>
      <v-spacer />
      <v-btn variant="text" prepend-icon="mdi-refresh" :loading="loading" @click="load">{{ t('刷新','Refresh') }}</v-btn>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="edit()">{{ t('注册节点','Register node') }}</v-btn>
    </div>
    <SubscriptionPolicy />
    <p class="mb-5 text-medium-emphasis">{{ t('远程节点每 20 秒同步一次。订阅只发布已确认的配置。远程流量按用户累计并计入额度。','Nodes poll every 20 seconds. Only confirmed links are published. Reported usage counts toward client quotas.') }}</p>
    <v-alert v-if="error" type="error" class="mb-3">{{ error }}</v-alert>
    <v-card v-if="!nodes.length && !loading" variant="outlined" class="pa-8 text-center">
      {{ t('还没有远程节点。注册后，在备用机上配置 Agent。','Register a node, then set up the agent on the remote host.') }}
    </v-card>
    <v-card v-for="n in nodes" :key="n.ID" class="pa-4 mb-4" variant="outlined">
      <div class="d-flex align-center flex-wrap ga-3">
        <strong>{{ n.Spec.Name }}</strong>
        <v-chip size="small" :color="n.Failure?'error':n.Ready&&online(n)?'success':'warning'">{{ status(n) }}</v-chip>
        <span>{{ n.Spec.Host }}</span>
        <v-spacer />
        <v-btn variant="text" @click="edit(n)">{{ t('编辑','Edit') }}</v-btn>
        <v-btn variant="text" :disabled="busy" @click="confirmAction(n,'rotate')">{{ t('轮换令牌','Rotate token') }}</v-btn>
        <v-btn variant="text" color="error" :disabled="busy || n.Spec.Enabled || !n.Ready" @click="confirmAction(n,'delete')">{{ t('删除','Delete') }}</v-btn>
      </div>
      <div class="my-2">Reality · TCP {{ n.Spec.RealityPort }} · {{ n.Spec.RealityClients.length }} {{ t('人','assigned') }}　
        Hysteria2 · UDP {{ n.Spec.HYPort }} · {{ n.Spec.HYClients.length }} {{ t('人','assigned') }}</div>
      <div class="text-caption text-medium-emphasis">{{ t('上次同步','Last sync') }} {{ n.Seen?new Date(n.Seen*1000).toLocaleString():'—' }}　
        {{ t('已应用 / 目标版本','Applied / desired') }} <code>{{ n.Applied.slice(0,12)||'—' }} / {{ n.Desired.slice(0,12) }}</code></div>
      <div v-if="n.Health" class="mt-3 d-flex flex-wrap ga-2">
        <v-chip size="small" :color="n.Health.Running ? 'success' : 'default'">
          sing-box · {{ n.Health.Running ? t('运行中','Running') : t('已停止','Stopped') }}
        </v-chip>
        <v-chip v-if="n.Health.Running" size="small" :color="n.Health.StatsOK ? 'success' : 'error'">
          {{ n.Health.StatsOK ? t('统计正常','Stats OK') : t('采集失败','Stats unavailable') }}
        </v-chip>
        <v-chip size="small" :color="n.Health.ProbeMS < 0 ? 'error' : 'default'">
          {{ t('出口 HTTPS','Egress HTTPS') }} · {{ n.Health.ProbeMS > 0 ? n.Health.ProbeMS+' ms' : n.Health.ProbeMS < 0 ? t('失败','Failed') : t('未配置','Off') }}
        </v-chip>
        <v-chip v-if="n.Health.CertError || n.Health.Expires" size="small"
          :color="n.Health.CertError || n.Health.Expires*1000-Date.now()<14*86400000 ? 'warning' : 'default'">
          {{ n.Health.CertError ? t('证书或重载异常','Certificate or reload error') : t('证书到期','TLS expiry')+' '+new Date(n.Health.Expires*1000).toLocaleDateString() }}
        </v-chip>
      </div>
      <div v-if="!online(n) && n.Health" class="text-caption">{{ t('离线，以上为最后一次上报','Offline, last reported values') }}</div>
      <details class="mt-3" v-if="Object.keys(n.Usage).length">
        <summary>{{ t('节点累计流量','Node lifetime usage') }} · ↑ {{ bytes(sum(n,'Up')) }} ↓ {{ bytes(sum(n,'Down')) }}</summary>
        <v-table density="compact">
          <thead><tr><th>{{ t('用户','Client') }}</th><th>{{ t('上传','Upload') }}</th><th>{{ t('下载','Download') }}</th></tr></thead>
          <tbody><tr v-for="(u,id) in n.Usage" :key="id">
            <td>{{ clients.find(c=>c.id===Number(id))?.name ?? '#'+id }}</td><td>{{ bytes(u.Up) }}</td><td>{{ bytes(u.Down) }}</td>
          </tr></tbody>
        </v-table>
      </details>
    </v-card>
    <v-dialog v-model="editing" max-width="680" :persistent="busy">
      <v-card class="pa-5">
        <h3 class="mb-4">{{ t('远程节点设置','Node settings') }}</h3>
        <v-alert v-if="error" type="error" class="mb-3">{{ error }}</v-alert>
        <v-text-field v-model.trim="draft.Name" :label="t('名称（英文、数字、横线、下划线）','Name (letters, numbers, - and _)')" />
        <v-text-field v-model.trim="draft.Host" :label="t('节点域名（与 HY2 证书一致）或 IPv4','Node hostname (HY2 certificate name) or IPv4')" />
        <v-text-field v-model.trim="draft.SNI" label="Reality SNI" />
        <v-row>
          <v-col><v-text-field v-model.number="draft.RealityPort" type="number" label="Reality TCP" /></v-col>
          <v-col><v-text-field v-model.number="draft.HYPort" type="number" label="Hysteria2 UDP" /></v-col>
        </v-row>
        <v-autocomplete v-for="key in protocols" :key="key" v-model="draft[key]" :items="clients" item-title="name" item-value="id" multiple chips closable-chips :label="(key==='HYClients'?'Hysteria2':'Reality')+t(' 授权用户',' clients')" />
        <v-switch v-model="draft.Enabled" color="primary" :label="t('启用节点','Enable node')" hide-details />
        <p class="text-caption">{{ t('停用后立即隐藏订阅链接。Agent 确认停用前，已下载的链接仍可能可用。','Disabling hides links immediately. Existing links can still work until the agent confirms the change.') }}</p>
        <v-card-actions>
          <v-spacer /><v-btn :disabled="busy" @click="editing=false">{{ t('取消','Cancel') }}</v-btn>
          <v-btn color="primary" :loading="busy" @click="save('save')">{{ t('保存','Save') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <v-dialog :model-value="!!token" persistent max-width="650">
      <v-card class="pa-6">
        <h3>{{ t('连接 Agent','Connect agent') }}</h3>
        <p class="my-4">{{ t('令牌仅显示一次。请写入备用机的令牌文件，权限设为 0600。','Shown once. Store the token on the agent host with mode 0600.') }}</p>
        <v-text-field readonly :model-value="endpoint" label="--panel" />
        <v-text-field readonly :model-value="token" label="Token" />
        <v-btn color="primary" @click="token=''">{{ t('已保存令牌','Token saved') }}</v-btn>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import SubscriptionPolicy from './SubscriptionPolicy.vue'
import HttpUtils from '@/plugins/httputil'
import { locale } from '@/locales'

const t=(zh:string,en:string)=>locale.startsWith('zh')?zh:en
const protocols=['RealityClients','HYClients'] as const
interface Spec { Name:string; Host:string; SNI:string; RealityPort:number; HYPort:number; Enabled:boolean; RealityClients:number[]; HYClients:number[] }
type Health={Running:boolean;StatsOK:boolean;CertError:boolean;ProbeMS:number;Expires:number}
type Traffic={Up:number;Down:number}
function sum(n:Row,key:keyof Traffic){return Object.values(n.Usage).reduce((a,v)=>a+v[key],0)}
function bytes(value:number){
  const i=Math.min(5,Math.floor(Math.log2(Math.max(1,value))/10))
  return (value/1024**i).toFixed(i?2:0)+' '+['B','KiB','MiB','GiB','TiB','PiB'][i]
}
interface Row { Health:Health|null;Usage:Record<string,Traffic>; ID:number; Generation:number; Spec:Spec; Seen:number; Failure:string; Ready:boolean; Applied:string; Desired:string }
type Client={id:number;name:string}
const blank=():Spec=>({Name:'',Host:'',SNI:'www.microsoft.com',RealityPort:47867,HYPort:443,Enabled:true,RealityClients:[],HYClients:[]})
const nodes=ref<Row[]>([]), clients=ref<Client[]>([]), draft=ref(blank()), current=ref<Row>()
const busy=ref(false), loading=ref(false),editing=ref(false),error=ref(''),token=ref('')
const endpoint=new URL('agent/sync',document.baseURI).href
const online=(n:Row)=>Date.now()/1000-n.Seen<90
function status(n:Row){
  if(n.Failure)return n.Failure==='rollback failed'?t('回滚失败','Rollback failed'):t('应用失败','Apply failed')
  if(!n.Seen)return t('等待连接','Not connected')
  if(!online(n))return t('离线','Offline')
  if(!n.Ready)return t('待同步','Pending')
  return n.Spec.Enabled?t('已同步','Synced'):t('已停用','Disabled')
}
async function load(){
  if(loading.value)return
  loading.value=true
  try {
    const r=await HttpUtils.get<{nodes:Row[];clients:Client[]}>('api/nodes')
    if(r.success){nodes.value=r.obj.nodes;clients.value=r.obj.clients;error.value=''}
    else error.value=r.msg
  } finally {loading.value=false}
}
function edit(n?:Row){
  error.value=''
  current.value=n
  draft.value=n?JSON.parse(JSON.stringify(n.Spec)):blank()
  for(const key of protocols)draft.value[key]=(draft.value[key]??[]).filter(id=>clients.value.some(c=>c.id===id))
  editing.value=true
}
function confirmAction(n:Row,action:'rotate'|'delete'){
  if(!window.confirm(action==='rotate'?t('旧令牌会立即失效，继续吗？','Invalidate the current token?'):t('确定删除节点？','Delete this node?')))return
  current.value=n
  void save(action)
}
async function save(Action:string){
  if(busy.value)return
  busy.value=true
  try {
    const r=await HttpUtils.post<{token:string}>('api/nodes',{Action,ID:current.value?.ID,Generation:current.value?.Generation,...(Action==='save'?draft.value:{})},{headers:{'Content-Type':'application/json'}})
    if(!r.success){error.value=r.msg;return}
    token.value=r.obj.token
    editing.value=false
    await load()
  } finally {busy.value=false}
}
let timer:ReturnType<typeof setInterval>
onMounted(()=>{void load();timer=setInterval(()=>{if(!editing.value&&!busy.value)void load()},20000)})
onUnmounted(()=>clearInterval(timer))
</script>
