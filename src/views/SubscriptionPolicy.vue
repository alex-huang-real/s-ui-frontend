<template>
  <v-card class="mb-5 pa-4" variant="outlined">
    <div class="d-flex align-center flex-wrap ga-3">
      <strong>{{ t('统一订阅策略','Subscription policy') }}</strong>
      <v-chip size="small" :color="saved?.Enabled ? 'success' : 'default'">
        {{ !saved ? '—' : saved.Enabled ? t('已启用','Enabled') : t('原有模板','Original templates') }}
      </v-chip>
      <v-spacer />
      <v-btn variant="text" :loading="loading" @click="load(true)">
        {{ t('配置','Configure') }}
      </v-btn>
    </div>
    <div v-if="saved?.Enabled" class="mt-2 text-body-2">
      Clash · {{ saved.RemoteFirst ? t('远程优先','Remote first') : t('本地优先','Local first') }}
      · {{ saved.Interval }} s　sing-box · URLTest · {{ saved.Tolerance }} ms
    </div>
    <v-alert v-if="error && !open" type="error" class="mt-2">{{ error }}</v-alert>
    <v-dialog v-model="open" max-width="680" :persistent="busy">
      <v-card class="pa-5">
        <h3>{{ t('统一订阅策略','Subscription policy') }}</h3>
        <v-switch v-model="draft.Enabled" color="primary" hide-details
          :label="t('对所有用户启用客户端自动切换','Enable client-side switching for all users')" />
        <p class="text-body-2 mb-4">{{ t('仅影响刷新后的 Clash 和 sing-box 订阅。关闭即可恢复原模板。','Only refreshed Clash and sing-box subscriptions change. Disable to restore the original templates.') }}</p>
        <template v-if="draft.Enabled">
          <v-alert type="info" variant="tonal" class="mb-4">
            {{ t('Clash 接管 Proxy、Failover、Auto 三组，按顺序选择可用节点。sing-box 默认选择延迟较低的节点。已有客户端可能记住手选项。','Clash manages Proxy, Failover and Auto. Failover uses the first healthy candidate. sing-box prefers lower latency. Clients may remember manual selections.') }}
          </v-alert>
          <v-select v-model="draft.RemoteFirst" :label="t('Clash 主备顺序','Clash priority')"
            :items="[{title:t('本地及外部链接 → 远程节点','Local and external → remote'),value:false},
                     {title:t('远程节点 → 本地及外部链接','Remote → local and external'),value:true}]" />
          <v-text-field v-model.trim="draft.URL" :label="t('客户端探测地址（HTTPS）','Client probe URL (HTTPS)')" />
          <v-row dense>
            <v-col cols="12" sm="6">
              <v-text-field v-model.number="draft.Interval" type="number" min="30" max="1800"
                :label="t('间隔（30–1800 秒）','Interval (30–1800 s)')" />
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field v-model.number="draft.Tolerance" type="number" min="1" max="1000"
                :label="t('择优容差（1–1000 毫秒）','Tolerance (1–1000 ms)')" />
            </v-col>
          </v-row>
          <v-checkbox v-model="draft.Interrupt" hide-details
            :label="t('sing-box 切换时断开旧连接（可能中断下载）','Interrupt existing sing-box connections on switch')" />
          <p class="text-caption">{{ t('候选包含用户的外部订阅节点。模板静态代理不自动加入。请确保规则指向 Proxy 或 Failover。','Candidates include client external links, excluding static template proxies. Route rules should use Proxy or Failover.') }}</p>
        </template>
        <v-alert v-if="error" type="error" class="mt-3">{{ error }}</v-alert>
        <v-card-actions>
          <v-spacer />
          <v-btn :disabled="busy" @click="open=false">{{ t('取消','Cancel') }}</v-btn>
          <v-btn color="primary" :loading="busy" @click="save">{{ t('保存','Save') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-card>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import HttpUtils from '@/plugins/httputil'
import { locale } from '@/locales'

const t = (zh:string,en:string) => locale.startsWith('zh') ? zh : en
interface Policy {
  Enabled:boolean
  RemoteFirst:boolean
  URL:string
  Interval:number
  Tolerance:number
  Interrupt:boolean
}
const endpoint = 'api/subscriptionPolicy'
const saved = ref<Policy>()
const draft = ref<Policy>({ Enabled:false, RemoteFirst:false, URL:'', Interval:60, Tolerance:80, Interrupt:false })
const open = ref(false), loading = ref(false), busy = ref(false), error = ref('')

async function load(edit:boolean) {
  loading.value = true
  error.value = ''
  try {
    const r = await HttpUtils.get<Policy>(endpoint)
    if (!r.success) { error.value = r.msg || t('读取失败','Load failed'); return }
    saved.value = r.obj
    draft.value = { ...r.obj }
    open.value = !!edit
  } finally { loading.value = false }
}
async function save() {
  if (!saved.value || busy.value) return
  const p = draft.value.Enabled ? draft.value : { ...saved.value, Enabled:false }
  if (!/^https:\/\/\S+$/i.test(p.URL) || !Number.isInteger(p.Interval) || p.Interval < 30 || p.Interval > 1800 ||
      !Number.isInteger(p.Tolerance) || p.Tolerance < 1 || p.Tolerance > 1000) {
    error.value = t('请检查 HTTPS 地址、间隔和容差。','Check the HTTPS URL, interval and tolerance.')
    return
  }
  busy.value = true
  try {
    const r = await HttpUtils.post<Policy>(endpoint,p,{headers:{'Content-Type':'application/json'}})
    if (!r.success) { error.value = r.msg || t('保存失败','Save failed'); return }
    saved.value = r.obj
    open.value = false
  } finally { busy.value = false }
}
onMounted(() => load(false))
</script>
