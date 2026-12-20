<template>
  <v-container class="fleet" fluid>
    <header class="toolbar">
      <div>
        <h2>{{ $t('pages.nodes') }}</h2>
        <div class="muted">{{ t('在线','Online') }} {{ onlineCount }} / {{ totalCount }}
          <span class="divider">·</span>{{ t('每 20 秒刷新','Refreshes every 20 s') }}</div>
      </div>
      <v-spacer />
      <v-btn variant="text" icon="mdi-refresh" size="small" :aria-label="t('刷新','Refresh')" :loading="loading" @click="load" />
      <v-btn color="primary" variant="flat" prepend-icon="mdi-plus" @click="edit()">{{ t('注册服务器','Register node') }}</v-btn>
    </header>
    <SubscriptionPolicy />
    <v-alert v-if="error && !editing" type="error" class="mb-4">{{ error }}</v-alert>
    <v-progress-linear v-if="loading && !nodes.length && !local" indeterminate color="primary" />
    <v-card v-else-if="!local && !nodes.length && !error" flat class="node empty">
      <v-icon size="42" color="primary">mdi-server-network-outline</v-icon>
      <h3>{{ t('还没有节点','No nodes yet') }}</h3>
      <p class="muted">{{ t('注册后，在远程服务器上连接 Agent。','Register a node and connect its agent.') }}</p>
    </v-card>
    <v-card v-if="local" flat class="node">
      <header class="identity">
        <div class="server"><v-icon size="26">mdi-server</v-icon></div>
        <div class="nodeName">
          <div class="line">
            <h3>{{ local.name || t('本机节点','Local node') }}</h3>
            <span class="state" :class="localTone(local)">{{ localStatusText(local) }}</span>
          </div>
          <div class="muted hostname">{{ localModeLabel(local) }}</div>
        </div>
        <v-spacer />
        <v-btn variant="text" color="primary" :disabled="busy" @click="editLocal" class="edit">
          <v-icon start>mdi-pencil-outline</v-icon>{{ t('编辑','Edit') }}
        </v-btn>
        <v-btn variant="text" color="primary" to="/inbounds" class="edit">
          <v-icon start>mdi-cog-outline</v-icon>{{ t('入站管理','Inbounds') }}
        </v-btn>
      </header>
      <div v-if="local.handoff && local.failure" class="stale text-error">{{ local.failure }}</div>
      <div v-else-if="local.handoff && !local.running" class="stale">{{ t('本机 Agent 离线，以下为最后上报的数据','Local agent offline · showing last reported values') }}</div>
      <section class="metrics">
        <div>
          <div class="label"><v-icon color="primary" size="18">mdi-arrow-top-right</v-icon>{{ t('累计上传','Uploaded') }}</div>
          <div class="metric">{{ bytes(local.up).split(' ')[0] }} <small>{{ bytes(local.up).split(' ')[1] }}</small></div>
        </div>
        <div>
          <div class="label"><v-icon color="teal" size="18">mdi-arrow-bottom-left</v-icon>{{ t('累计下载','Downloaded') }}</div>
          <div class="metric">{{ bytes(local.down).split(' ')[0] }} <small>{{ bytes(local.down).split(' ')[1] }}</small></div>
        </div>
        <div>
          <div class="label"><v-icon size="18" color="primary">mdi-layers-outline</v-icon>{{ t('运行模式','Runtime') }}</div>
          <div class="metric compact">{{ local.handoff ? 'handoff' : local.mode }}</div>
        </div>
        <div>
          <div class="label"><v-icon size="18" color="teal">mdi-lan-connect</v-icon>{{ t('本机入站','Inbounds') }}</div>
          <div class="metric compact">{{ local.inbounds.filter(i => i.enable).length }} / {{ local.inbounds.length }}</div>
        </div>
      </section>
      <div v-if="local.inbounds.length" class="protocols">
        <div v-for="inb in local.inbounds" :key="inb.id" class="protocol">
          <v-icon size="20" :color="inb.enable ? 'primary' : undefined">{{ inb.type === 'hysteria2' ? 'mdi-lightning-bolt-outline' : 'mdi-shield-lock-outline' }}</v-icon>
          <b>{{ inb.tag }}</b>
          <span class="muted port">{{ inb.type }}</span>
          <v-spacer />
          <span class="assigned">{{ inb.enable ? t('启用','Enabled') : t('停用','Disabled') }}</span>
        </div>
      </div>
      <footer>
        <div class="health">
          <span :class="local.running ? 'good' : 'muted'">
            <v-icon size="16">{{ local.running ? 'mdi-check-circle-outline' : 'mdi-stop-circle-outline' }}</v-icon>
            sing-box {{ local.running ? t('运行中','running') : t('已停止','stopped') }}
          </span>
          <span v-if="local.handoff" class="muted">{{ t('上次同步','Last sync') }} {{ local.seen ? new Date(local.seen*1000).toLocaleString() : '—' }}</span>
        </div>
        <v-btn v-if="local.handoff" size="small" color="primary" variant="text" :aria-expanded="localExpanded"
          :append-icon="localExpanded ? 'mdi-chevron-up' : 'mdi-chevron-down'" @click="localExpanded = !localExpanded">
          {{ localExpanded ? t('收起详情','Hide details') : t('查看详情','Details') }}
        </v-btn>
      </footer>
      <section v-if="local.handoff && localExpanded" class="details">
        <div class="versions">
          <span>{{ t('交接代次','Epoch') }} <code>{{ local.epoch?.slice(0,12) || '—' }}</code></span>
          <span>{{ t('已应用版本','Applied') }} <code>{{ local.applied?.slice(0,12) || '—' }}</code></span>
          <span>{{ t('目标版本','Desired') }} <code>{{ local.desired?.slice(0,12) || '—' }}</code></span>
        </div>
        <p class="muted">{{ t('本机静态模板由宿主交接目录锁定，如需调整入站或路由请先按回退流程归还后再修改。','Local template is locked by the host handoff bundle. Return the handoff before modifying inbounds or routes.') }}</p>
      </section>
    </v-card>
    <v-card v-for="n in nodes" :key="n.ID" flat class="node">
      <header class="identity">
        <div class="server"><v-icon size="26">mdi-server-network</v-icon></div>
        <div class="nodeName">
          <div class="line">
            <h3>{{ nodeName(n) }}</h3>
            <span class="state" :class="tone(n)">{{ status(n) }}</span>
          </div>
          <div class="muted hostname">{{ nodeHost(n) || t('未绑定域名/IP','No bound domain/IP') }}</div>
        </div>
        <v-spacer />
        <v-btn variant="text" color="primary" :disabled="busy" @click="edit(n)" class="edit">
          <v-icon start>mdi-pencil-outline</v-icon>{{ t('编辑','Edit') }}
        </v-btn>
        <v-menu location="bottom end">
          <template #activator="{props}">
            <v-btn v-bind="props" icon="mdi-dots-horizontal" variant="text" size="small" :aria-label="t('更多操作','More actions')" />
          </template>
          <v-list density="compact">
            <v-list-item prepend-icon="mdi-key-outline" :disabled="busy" @click="confirmAction(n,'rotate')" :title="t('轮换令牌','Rotate token')" />
            <v-list-item prepend-icon="mdi-delete-outline" base-color="error" :disabled="busy || nodeEnabled(n) || (!!n.Spec && !n.Ready)"
              :title="t('移除服务器','Delete node')" :subtitle="nodeEnabled(n) || (!!n.Spec && !n.Ready) ? t('请先停用并等待同步','Disable and wait for sync') : undefined"
              @click="confirmAction(n,'delete')" />
          </v-list>
        </v-menu>
      </header>
      <div v-if="n.Health && !online(n)" class="stale">{{ t('服务器离线，以下为最后上报的数据','Offline · showing last reported values') }}</div>
      <section class="metrics">
        <div v-for="key in directions" :key="key">
          <div class="label"><v-icon :color="key==='Up'?'primary':'teal'" size="18">{{ key==='Up'?'mdi-arrow-top-right':'mdi-arrow-bottom-left' }}</v-icon>
            {{ key==='Up'?t('累计上传','Uploaded'):t('累计下载','Downloaded') }}</div>
          <div class="metric">{{ bytes(sum(n,key)).split(' ')[0] }} <small>{{ bytes(sum(n,key)).split(' ')[1] }}</small></div>
        </div>
        <div>
          <div class="label"><v-icon size="18" color="primary">mdi-pulse</v-icon>{{ t('出口延迟','Egress latency') }}</div>
          <div v-if="n.Health && n.Health.ProbeMS>0" class="metric">{{ n.Health.ProbeMS }} <small>ms</small></div>
          <div v-else class="metric compact" :class="{'text-error': n.Health?.ProbeMS}">{{ n.Health?.ProbeMS?t('探测失败','Failed'):t('未配置','Off') }}</div>
        </div>
        <div>
          <div class="label"><v-icon size="18" color="teal">mdi-shield-check-outline</v-icon>{{ t('证书到期','TLS expiry') }}</div>
          <div class="metric compact" :class="certTone(n)">{{ n.Health?.CertError ? t('重载异常','Reload error') : n.Health?.Expires ? date(n.Health.Expires) : '—' }}</div>
        </div>
      </section>
      <div v-if="n.Spec" class="protocols">
        <div v-for="p in protocols" :key="p.port" class="protocol">
          <v-icon size="20" color="primary">{{ p.icon }}</v-icon>
          <b>{{ p.name }}</b>
          <span class="muted port">{{ p.transport }} {{ n.Spec[p.port] }}</span>
          <v-spacer />
          <span class="assigned"><v-icon size="17">mdi-account-outline</v-icon>{{ n.Spec[p.users].length }} {{ t('人','users') }}</span>
        </div>
      </div>
      <div v-else class="protocols">
        <div class="protocol">
          <v-icon size="20" color="primary">mdi-router-network</v-icon>
          <b>{{ t('已绑定入站','Bound inbounds') }}</b>
          <span class="muted port">{{ n.InboundCount ?? 0 }}</span>
          <v-spacer />
          <v-btn size="small" variant="text" color="primary" to="/inbounds">{{ t('前往入站管理','Manage inbounds') }}</v-btn>
        </div>
      </div>
      <footer>
        <div class="health">
          <template v-if="n.Health">
            <span :class="n.Health.Running && online(n)?'good':'muted'">
              <v-icon size="16">{{ n.Health.Running?'mdi-check-circle-outline':'mdi-stop-circle-outline' }}</v-icon>
              sing-box {{ n.Health.Running?t('运行中','running'):t('已停止','stopped') }}
            </span>
            <span v-if="n.Health.Running" :class="!online(n)?'muted':n.Health.StatsOK?'good':'text-error'">
              <v-icon size="16">{{ n.Health.StatsOK?'mdi-check-circle-outline':'mdi-alert-circle-outline' }}</v-icon>
              {{ n.Health.StatsOK?t('统计正常','Stats OK'):t('采集失败','Stats unavailable') }}
            </span>
          </template>
          <span class="muted">{{ t('上次同步','Last sync') }} {{ n.Seen?new Date(n.Seen*1000).toLocaleString():'—' }}</span>
        </div>
        <v-btn size="small" color="primary" variant="text" :aria-expanded="expanded.includes(n.ID)"
          :append-icon="expanded.includes(n.ID)?'mdi-chevron-up':'mdi-chevron-down'" @click="toggle(n.ID)">
          {{ expanded.includes(n.ID)?t('收起详情','Hide details'):t('查看详情','Details') }}
        </v-btn>
      </footer>
      <section v-if="expanded.includes(n.ID)" class="details">
        <div class="versions">
          <span>{{ t('已应用版本','Applied') }} <code>{{ n.Applied.slice(0,12)||'—' }}</code></span>
          <span>{{ t('目标版本','Desired') }} <code>{{ n.Desired.slice(0,12)||'—' }}</code></span>
        </div>
        <v-table v-if="Object.keys(n.Usage).length" density="compact">
          <thead><tr><th>{{ t('用户','Client') }}</th><th>{{ t('上传','Upload') }}</th><th>{{ t('下载','Download') }}</th></tr></thead>
          <tbody><tr v-for="(u,id) in n.Usage" :key="id">
            <td>{{ clients.find(c=>c.id===Number(id))?.name ?? '#'+id }}</td><td>{{ bytes(u.Up) }}</td><td>{{ bytes(u.Down) }}</td>
          </tr></tbody>
        </v-table>
        <p class="muted">{{ t('流量计入用户额度。出口延迟为服务器发起的 HTTPS 请求耗时。','Traffic counts toward client quotas. Latency measures outbound HTTPS from the node.') }}</p>
      </section>
    </v-card>
    <v-dialog v-model="editingLocal" max-width="480" :persistent="busy">
      <v-card class="pa-6" rounded="xl">
        <h3 class="mb-4">{{ t('本机节点名称','Local node name') }}</h3>
        <v-alert v-if="error" type="error" class="mb-3">{{ error }}</v-alert>
        <v-text-field v-model.trim="localNameDraft" :placeholder="t('本机节点','Local node')" :label="t('显示名称（留空恢复默认）','Display name (leave blank for default)')" maxlength="48" />
        <p class="text-caption">{{ t('仅修改面板显示名称，不影响交接模板、用户凭据或订阅链接。','Display name only; does not affect the handoff template, credentials, or subscriptions.') }}</p>
        <v-card-actions>
          <v-spacer /><v-btn :disabled="busy" @click="editingLocal=false">{{ t('取消','Cancel') }}</v-btn>
          <v-btn color="primary" :loading="busy" @click="saveLocalName">{{ t('保存','Save') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <v-dialog v-model="editing" max-width="520" :persistent="busy">
      <v-card class="pa-6" rounded="xl">
        <h3 class="mb-4">{{ current ? t('编辑服务器','Edit node') : t('添加服务器','Add node') }}</h3>
        <v-alert v-if="error" type="error" class="mb-3">{{ error }}</v-alert>
        <v-text-field v-model.trim="draft.Name" :label="t('服务器名称','Node name')" maxlength="48" />
        <v-text-field v-model.trim="draft.Host" :label="t('绑定域名或 IP（可选，供入站继承）','Bound domain or IP (optional, inherited by inbounds)')" />
        <p class="text-caption mb-2">{{ t('协议、端口与证书请在「入站管理」中配置并绑定到此服务器。','Configure protocols, ports, and TLS in Inbound Management and bind them to this node.') }}</p>
        <v-switch v-model="draft.Enabled" color="primary" :label="t('启用服务器','Enable node')" hide-details />
        <p class="text-caption">{{ t('停用后立即隐藏订阅链接。Agent 确认停用前，已下载的链接仍可能可用。','Disabling hides links immediately. Existing links can still work until the agent confirms the change.') }}</p>
        <v-card-actions>
          <v-spacer /><v-btn :disabled="busy" @click="editing=false">{{ t('取消','Cancel') }}</v-btn>
          <v-btn color="primary" :loading="busy" @click="save('save')">{{ t('保存','Save') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <v-dialog :model-value="!!token" persistent max-width="680">
      <v-card class="pa-6" rounded="xl">
        <h3>{{ t('连接 Agent','Connect agent') }}</h3>
        <p class="my-3">{{ t('令牌仅显示一次。在目标机器执行下方命令完成注册（自动写入 token、agent.env 并启动服务）。','Shown once. Run the command below on the agent host to register (writes token, agent.env, and starts the service).') }}</p>
        <v-btn-toggle v-model="connectMode" mandatory density="compact" color="primary" class="mb-4">
          <v-btn value="remote">{{ t('远端 HTTPS','Remote HTTPS') }}</v-btn>
          <v-btn value="socket">{{ t('同机 Unix Socket','Same-host Socket') }}</v-btn>
        </v-btn-toggle>
        <v-textarea
          readonly
          auto-grow
          rows="2"
          variant="outlined"
          :model-value="registerCmd"
          :label="t('一键注册命令','Register command')"
          append-inner-icon="mdi-content-copy"
          @click:append-inner="copyText(registerCmd)"
        />
        <v-text-field readonly :model-value="connectMode==='socket' ? '/run/s-ui/agent.sock' : endpoint" :label="connectMode==='socket' ? '--panel-socket' : '--panel'" />
        <v-text-field readonly :model-value="token" label="Token" />
        <v-card-actions class="px-0">
          <v-btn variant="tonal" prepend-icon="mdi-content-copy" @click="copyText(registerCmd)">
            {{ copied ? t('已复制','Copied') : t('复制命令','Copy command') }}
          </v-btn>
          <v-spacer />
          <v-btn color="primary" @click="token=''">{{ t('已保存令牌','Token saved') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import SubscriptionPolicy from './SubscriptionPolicy.vue'
import HttpUtils from '@/plugins/httputil'
import { locale } from '@/locales'

const t=(zh:string,en:string)=>locale.startsWith('zh')?zh:en
interface NodeSettings { Name:string; Host:string; Enabled:boolean }
interface Spec extends NodeSettings { SNI:string; RealityPort:number; HYPort:number; RealityClients:number[]; HYClients:number[] }
type Health={Running:boolean;StatsOK:boolean;CertError:boolean;ProbeMS:number;Expires:number}
type Traffic={Up:number;Down:number}
interface LocalInbound { id:number; tag:string; type:string; enable:boolean }
interface LocalStatus { name?:string; mode:string; handoff:boolean; running:boolean; ready:boolean; epoch?:string; applied?:string; desired?:string; failure?:string; seen?:number; up:number; down:number; inbounds:LocalInbound[] }
function sum(n:Row,key:keyof Traffic){return Object.values(n.Usage).reduce((a,v)=>a+v[key],0)}
function bytes(value:number){
  const i=Math.min(5,Math.floor(Math.log2(Math.max(1,value))/10))
  return (value/1024**i).toFixed(i?2:0)+' '+['B','KiB','MiB','GiB','TiB','PiB'][i]
}
interface Row { Health:Health|null;Usage:Record<string,Traffic>; ID:number; Name?:string; Host?:string; Enabled?:boolean; InboundCount?:number; Generation:number; Spec:Spec|null; Seen:number; Failure:string; Ready:boolean; Applied:string; Desired:string }
type Client={id:number;name:string}
const blank=():NodeSettings=>({Name:'',Host:'',Enabled:true})
const nodeName=(n:Row)=>n.Name||n.Spec?.Name||''
const nodeHost=(n:Row)=>n.Host||n.Spec?.Host||''
const nodeEnabled=(n:Row)=>typeof n.Enabled==='boolean'?n.Enabled:!!n.Spec?.Enabled
const nodes=ref<Row[]>([]), local=ref<LocalStatus|null>(null), clients=ref<Client[]>([]), draft=ref(blank()), current=ref<Row>()
const localExpanded=ref(false), editingLocal=ref(false), localNameDraft=ref('')
const busy=ref(false), loading=ref(false),editing=ref(false),error=ref(''),token=ref('')
const connectMode=ref<'remote'|'socket'>('remote'), copied=ref(false)
const endpoint=new URL('agent/sync',document.baseURI).href
const registerCmd=computed(()=>connectMode.value==='socket'
  ? `sudo s-ui-agent register -panel-socket /run/s-ui/agent.sock -token ${token.value} -start`
  : `sudo s-ui-agent register -panel ${endpoint} -token ${token.value} -start`)
async function copyText(text:string){
  try {
    await navigator.clipboard.writeText(text)
    copied.value=true
    setTimeout(()=>{copied.value=false},1500)
  } catch { /* ignore */ }
}
const online=(n:Row)=>Date.now()/1000-n.Seen<90
const onlineCount=computed(()=>nodes.value.filter(online).length+(local.value?.running?1:0))
const totalCount=computed(()=>nodes.value.length+(local.value?1:0))
function localModeLabel(l:LocalStatus){
  if(l.handoff)return t('控制面已分离 · 同机交接 Agent','Controller + same-host handoff agent')
  if(l.mode==='controller')return t('纯控制模式（无本机核心）','Controller mode (no local core)')
  if(l.mode==='shadow')return t('影子模式（内嵌核心）','Shadow mode (embedded core)')
  return t('传统单进程（内嵌核心）','Legacy mode (embedded core)')
}
function localTone(l:LocalStatus){
  if(l.failure || (l.handoff && l.seen && !l.running))return 'text-error'
  if(l.handoff && (!l.ready || !l.seen))return 'text-warning'
  return l.running?'good':'muted'
}
function localStatusText(l:LocalStatus){
  if(l.failure)return t('异常','Error')
  if(l.handoff){
    if(!l.seen)return t('等待连接','Not connected')
    if(!l.running)return t('离线','Offline')
    if(!l.ready)return t('待同步','Pending')
    return t('已同步','Synced')
  }
  return l.running?t('运行中','Running'):t('已停止','Stopped')
}
const expanded=ref<number[]>([])
function toggle(id:number){
  expanded.value=expanded.value.includes(id)?expanded.value.filter(i=>i!==id):[...expanded.value,id]
}
const directions=['Up','Down'] as const
const protocols=[
  {name:'Reality',icon:'mdi-shield-lock-outline',transport:'TCP',port:'RealityPort',users:'RealityClients'},
  {name:'Hysteria2',icon:'mdi-lightning-bolt-outline',transport:'UDP',port:'HYPort',users:'HYClients'}
] as const
const date=(seconds:number)=>new Date(seconds*1000).toLocaleDateString(undefined,{year:'numeric',month:'2-digit',day:'2-digit'})
function certTone(n:Row){
  if (!n.Health) return ''
  const left=n.Health.Expires*1000-Date.now()
  if(n.Health.CertError || (n.Health.Expires && left<0))return 'text-error'
  return n.Health.Expires && left<14*86400000?'text-warning':''
}
function tone(n:Row){
  if(n.Failure || (n.Seen && !online(n)))return 'text-error'
  if(!n.Ready || !n.Seen)return 'text-warning'
  return nodeEnabled(n)?'good':'muted'
}
function status(n:Row){
  if(n.Failure)return n.Failure==='rollback failed'?t('回滚失败','Rollback failed'):t('应用失败','Apply failed')
  if(!n.Seen)return t('等待连接','Not connected')
  if(!online(n))return t('离线','Offline')
  if(!n.Ready)return t('待同步','Pending')
  return nodeEnabled(n)?t('已同步','Synced'):t('已停用','Disabled')
}
async function load(){
  if(loading.value)return
  loading.value=true
  try {
    const r=await HttpUtils.get<{nodes:Row[];clients:Client[];local?:LocalStatus}>('api/nodes')
    if(r.success){nodes.value=r.obj.nodes;clients.value=r.obj.clients;local.value=r.obj.local??null;error.value=''}
    else error.value=r.msg
  } finally {loading.value=false}
}
function editLocal(){
  error.value=''
  localNameDraft.value=local.value?.name??''
  editingLocal.value=true
}
async function saveLocalName(){
  if(busy.value)return
  busy.value=true
  try {
    const r=await HttpUtils.post<{token:string}>('api/nodes',{Action:'localName',Name:localNameDraft.value},{headers:{'Content-Type':'application/json'}})
    if(!r.success){error.value=r.msg;return}
    editingLocal.value=false
    await load()
  } finally {busy.value=false}
}
function edit(n?:Row){
  error.value=''
  current.value=n
  draft.value=blank()
  if(n){
    draft.value={Name:nodeName(n),Host:nodeHost(n),Enabled:nodeEnabled(n)}
  }
  editing.value=true
}
function confirmAction(n:Row,action:'rotate'|'delete'){
  if(!window.confirm(action==='rotate'?t('旧令牌会立即失效，继续吗？','Invalidate the current token?'):t('确定移除服务器？','Delete this node?')))return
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
onMounted(()=>{void load();timer=setInterval(()=>{if(!editing.value&&!editingLocal.value&&!busy.value)void load()},20000)})
onUnmounted(()=>clearInterval(timer))
</script>

<style scoped>
.fleet {
  --hair: rgba(var(--v-theme-on-surface),.095);
  --sub: rgba(var(--v-theme-on-surface),.66);
  --positive: #08785b;
  --tint: rgba(var(--v-theme-primary),.065);
  max-width: 1180px;
  padding: 32px 24px;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
:global(.v-theme--dark .fleet) { --positive: #61d6b3; }
.toolbar,.identity,.line,.label,.protocol,footer,.health,.health span,.assigned,.versions {
  display:flex;align-items:center;gap:10px;
}
.toolbar {margin-bottom:24px}
h2 {margin:0;font-size:24px;line-height:1.4;margin-bottom:4px}
h3 {font-size:20px;line-height:1.35}
.node h3 {margin:0}
.muted,.label,small,.assigned,.versions {color:var(--sub);font-size:13px}
.divider {padding:0 8px}
.node,.fleet :deep(.policy) {
  border:1px solid var(--hair);border-radius:16px;
  box-shadow:0 3px 10px rgba(25,45,75,.035);
  margin-bottom:20px;
}
.node {--pad:24px}
.empty {text-align:center;padding:50px 16px}
.empty h3 {margin:14px 0 6px}
.identity {padding:22px var(--pad);gap:12px}
.server,.fleet :deep(.policyIcon) {
  display:grid;place-items:center;border-radius:12px;
  color:rgb(var(--v-theme-primary));background:var(--tint);
  width:46px;height:46px;flex-shrink:0;
}
.nodeName {min-width:0}
.hostname {margin-top:3px;overflow-wrap:anywhere}
.line {flex-wrap:wrap;overflow-wrap:anywhere}
.state,.fleet :deep(.policyState) {
  display:inline-flex;align-items:center;gap:6px;border-radius:20px;
  font-size:12px;font-weight:600;padding:3px 10px;
  background:color-mix(in srgb,currentColor 9%,transparent);
}
.state::before,.fleet :deep(.policyState::before) {content:'';width:6px;height:6px;background:currentColor;border-radius:50%}
.good,.fleet :deep(.policyState.enabled) {color:var(--positive)}
.stale {padding:0 var(--pad) 16px;color:var(--sub)}
.metrics,.protocols {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:0 var(--pad)}
.metrics {background:rgba(var(--v-theme-on-surface),.033);padding:20px 0;border-radius:12px}
.metrics>div {padding:0 24px;border-inline-start:1px solid var(--hair)}
.metrics>div:first-child {border:none}
.label,.assigned,.health span {gap:5px}
.metric {font-size:24px;font-weight:600;line-height:31px;margin-top:6px}
.metric small {font-size:14px;font-weight:500}
.compact {font-size:20px}
.protocols {grid-template-columns:repeat(2,minmax(0,1fr));padding:21px 0}
.protocol {padding-inline:24px}
.protocol+.protocol {border-inline-start:1px solid var(--hair)}
.port {font-variant-numeric:tabular-nums}
footer,.details {border-top:1px solid var(--hair);padding:12px var(--pad)}
footer {justify-content:space-between}
.health,.versions {gap:8px 20px;flex-wrap:wrap;font-size:13px}
.details {padding-block:20px}
.versions {margin-bottom:12px}
code {color:rgb(var(--v-theme-on-surface));padding-inline-start:6px}
.details p {margin-top:12px}
@media(max-width:900px){
  .metrics>div,.protocol {padding-inline:14px}
  .protocols {grid-template-columns:1fr;padding:6px 0}
  .protocol {padding-block:13px}
  .protocol+.protocol {border-inline-start:none;border-top:1px solid var(--hair)}
}
@media(max-width:720px){
  .fleet {padding:20px 12px}
  .fleet :deep(.policy .policyIcon) {display:none}
  .node {--pad:14px}
  .toolbar,.identity {gap:4px}
  .toolbar {margin-bottom:16px}
  .toolbar>div:first-child {min-width:0}
  h2 {font-size:20px}
  h3 {font-size:17px}
  .identity {padding-block:16px}
  .server {width:36px;height:36px;margin-inline-end:6px}
  .hostname {font-size:12px}
  .line {gap:5px}
  .edit {min-width:0;padding:0 6px}
  .edit :deep(.v-icon) {display:none}
  .metrics {grid-template-columns:repeat(2,minmax(0,1fr));row-gap:18px;padding:15px 0}
  .metrics>div:nth-child(odd){border:none}
  .metric {font-size:20px;line-height:24px}
  .compact {font-size:16px}
  .protocol {padding-inline:2px;gap:6px}
  .health {gap:5px 12px}
  footer {align-items:flex-end;gap:0}
  footer .v-btn {padding:0 4px}
  .muted,.health,.assigned {font-size:12px}
}
</style>
