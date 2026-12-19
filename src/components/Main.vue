<template>
  <LogVue
    v-model="logModal.visible"
    :control="logModal"
    :visible="logModal.visible"
  />
  <Backup
    v-model="backupModal.visible"
    :control="backupModal"
    :visible="backupModal.visible"
  />
  <UsageStats v-model:visible="usageStatsModal.visible" />
  <v-container
    class="fill-height"
    :loading="loading"
  >
    <v-responsive :class="reloadItems.length>0 ? 'fill-height text-center' : 'align-center'">
      <v-row class="d-flex align-center justify-center">
        <v-col cols="auto">
          <v-img
            src="@/assets/logo.svg"
            :width="reloadItems.length>0 ? 100 : 200"
          />
        </v-col>
      </v-row>
      <v-row class="d-flex align-center justify-center">
        <v-col cols="auto">
          <v-dialog
            v-model="menu"
            :close-on-content-click="false"
            transition="scale-transition"
            max-width="800"
          >
            <template #activator="{ props }">
              <v-btn
                v-bind="props"
                hide-details
                variant="tonal"
                elevation="3"
              >
                {{ $t('main.tiles') }} <v-icon icon="mdi-star-plus" />
              </v-btn>
            </template>
            <v-card rounded="xl">
              <v-card-title>
                <v-row>
                  <v-col>
                    {{ $t('main.tiles') }}
                  </v-col>
                  <v-spacer />
                  <v-col cols="auto">
                    <v-icon
                      :aria-label="$t('actions.close')"
                      icon="mdi-close"
                      @click="menu = false"
                    />
                  </v-col>
                </v-row>
              </v-card-title>
              <v-divider />
              <v-row
                v-for="(items, mi) in menuItems"
                :key="mi"
                density="compact"
              >
                <v-col cols="12">
                  <v-card
                    :subtitle="items.title"
                    variant="flat"
                  >
                    <v-card-text>
                      <v-row density="compact">
                        <v-col
                          v-for="item in items.value"
                          :key="item.title ?? item"
                          cols="12"
                          md="6"
                          lg="3"
                        >
                          <v-switch
                            v-model="reloadItems"
                            density="compact"
                            :value="item.value"
                            color="primary"
                            :label="item.title"
                            hide-details
                          />
                        </v-col>
                      </v-row>
                    </v-card-text>
                  </v-card>
                </v-col>
              </v-row>
            </v-card>
          </v-dialog>
          <v-btn
            variant="tonal"
            hide-details 
            style="margin-inline-start: 10px;"
            elevation="3"
            @click="backupModal.visible = true"
          >
            {{ $t('main.backup.title') }}<v-icon icon="mdi-backup-restore" />
          </v-btn>
          <v-btn
            variant="tonal"
            hide-details
            style="margin-inline-start: 10px;"
            elevation="3"
            @click="logModal.visible = true"
          >
            {{ $t('basic.log.title') }} <v-icon icon="mdi-list-box-outline" />
          </v-btn>
          <v-btn
            variant="tonal"
            hide-details
            style="margin-inline-start: 10px;"
            elevation="3"
            @click="usageStatsModal.visible = true"
          >
            {{ $t('main.stats.title') }} <v-icon icon="mdi-chart-box-outline" />
          </v-btn>
          <v-select
            v-if="nodeOptions.length > 1"
            v-model="selectedNode"
            :items="nodeOptions"
            item-title="title"
            item-value="value"
            density="compact"
            variant="outlined"
            hide-details
            prepend-inner-icon="mdi-server-network"
            style="display: inline-block; width: 200px; margin-inline-start: 10px; vertical-align: middle;"
            @update:model-value="switchNode"
          />
        </v-col>
      </v-row>
      <v-row
        v-if="isRemoteNode"
        class="d-flex align-center justify-center"
        style="margin-top: 4px;"
      >
        <v-col cols="auto">
          <v-chip
            size="small"
            variant="tonal"
            :color="telemetryChipColor"
            :prepend-icon="telemetryChipIcon"
          >
            {{ telemetryChipText }}
          </v-chip>
        </v-col>
      </v-row>
      <v-row :key="viewKey">
        <v-col
          v-for="i in reloadItems"
          :key="i"
          cols="12"
          sm="6"
          md="3"
        >
          <v-card
            class="rounded-lg"
            variant="outlined"
            height="210px"
            elevation="5"
          >
            <v-card-title>
              {{ menuItems.flatMap(cat => cat.value).find(m => m.value == i)?.title }}
              <template v-if="i == 'i-sys'">
                <v-icon
                  v-tooltip:top="$t('actions.update')"
                  :aria-label="$t('actions.update')"
                  icon="mdi-update"
                  color="primary"
                  size="small"
                  style="margin-inline-start: 10px;"
                  @click="reloadSys()"
                />
              </template>
              <template v-if="i == 'h-net'">
                <v-icon
                  v-tooltip:top="'↓' + 
                    HumanReadable.sizeFormat(tilesData.net?.recv) + ' - ' + 
                    HumanReadable.sizeFormat(tilesData.net?.sent) + '↑'"
                  icon="mdi-information"
                  color="primary"
                  size="small"
                  style="margin-inline-start: 10px;"
                />
              </template>
            </v-card-title>
            <v-card-text
              style="padding: 0 16px;"
              align="center"
              justify="center"
            >
              <Gauge
                v-if="i.charAt(0) == 'g'"
                :tiles-data="tilesData"
                :type="i"
              />
              <History
                v-if="i.charAt(0) == 'h'"
                :tiles-data="tilesData"
                :type="i"
              />
              <template v-if="i == 'i-sys'">
                <v-row>
                  <v-col cols="3">
                    {{ $t('main.info.host') }}
                  </v-col>
                  <v-col
                    cols="9"
                    style="text-wrap: nowrap; overflow: hidden"
                  >
                    {{ tilesData.sys?.hostName }}
                  </v-col>
                  <v-col cols="3">
                    {{ $t('main.info.cpu') }}
                  </v-col>
                  <v-col cols="9">
                    <v-chip
                      density="compact"
                      variant="flat"
                    >
                      <v-tooltip
                        activator="parent"
                        location="top"
                        style="direction: ltr;"
                      >
                        {{ tilesData.sys?.cpuType }}
                      </v-tooltip>
                      {{ tilesData.sys?.cpuCount }} {{ $t('main.info.core') }}
                    </v-chip>
                  </v-col>
                  <v-col cols="3">
                    IP
                  </v-col>
                  <v-col cols="9">
                    <v-chip
                      v-if="tilesData.sys?.ipv4?.length>0"
                      density="compact"
                      color="primary"
                      variant="flat"
                    >
                      <v-tooltip
                        activator="parent"
                        location="top"
                        style="direction: ltr;"
                      >
                        <span style="white-space: pre-line">{{ (tilesData.sys?.ipv4 ?? []).join('\n') }}</span>
                      </v-tooltip>
                      IPv4
                    </v-chip>
                    <v-chip
                      v-if="tilesData.sys?.ipv6?.length>0"
                      density="compact"
                      color="primary"
                      variant="flat"
                    >
                      <v-tooltip
                        activator="parent"
                        location="top"
                        style="direction: ltr;"
                      >
                        <span style="white-space: pre-line">{{ (tilesData.sys?.ipv6 ?? []).join('\n') }}</span>
                      </v-tooltip>
                      IPv6
                    </v-chip>
                  </v-col>
                  <v-col cols="3">
                    {{ isRemoteNode ? 'Agent' : 'S-UI' }}
                  </v-col>
                  <v-col cols="9">
                    <v-chip
                      v-if="tilesData.sys?.appVersion || tilesData.sys?.coreVersion"
                      v-tooltip:top="{ text: 'Sing-Box v' + tilesData.sys?.coreVersion, disabled: !tilesData.sys?.coreVersion }"
                      density="compact"
                      color="primary"
                    >
                      {{ tilesData.sys?.appVersion ? 'v' + tilesData.sys.appVersion : 'Sing-Box v' + tilesData.sys?.coreVersion }}
                    </v-chip>
                    <span v-else>-</span>
                    <v-chip
                      v-if="!isRemoteNode && Data().update?.status === 'available'"
                      v-tooltip:top="$t('update.hint', { current: Data().update?.current })"
                      density="compact"
                      color="info"
                      variant="flat"
                      prepend-icon="mdi-update"
                      class="ms-1"
                      @click="Data().updateVisible = true"
                    >
                      v{{ Data().update?.latest }}
                    </v-chip>
                  </v-col>
                  <v-col cols="3">
                    {{ $t('main.info.uptime') }}
                  </v-col>
                  <v-col
                    v-tooltip:top="$t('main.info.startupTime')
                      + ': ' + new Date((tilesData.sys?.bootTime || 0) * 1000).toLocaleString(locale)"
                    cols="9"
                  >
                    {{ HumanReadable.formatSecond((Date.now()/1000) - tilesData.sys?.bootTime) }}
                  </v-col>
                </v-row>
              </template>
              <template v-if="i == 'i-sbd'">
                <v-row>
                  <v-col cols="4">
                    {{ $t('main.info.running') }}
                  </v-col>
                  <v-col cols="8">
                    <v-chip
                      v-if="!isRemoteNode && Data().runtimeMode === 'controller'"
                      density="compact"
                      color="info"
                    >
                      {{ locale.startsWith('zh') ? '纯控制面' : 'Controller only' }}
                    </v-chip>
                    <v-chip
                      v-else-if="tilesData.sbd?.running"
                      density="compact"
                      color="success"
                      variant="flat"
                    >
                      {{ $t('yes') }}
                    </v-chip> 
                    <!-- A core stopped on purpose reads the same as a crashed
                         one here, and the operator has to be able to tell. -->
                    <v-chip
                      v-else-if="!isRemoteNode && tilesData.sbd?.maintenance"
                      density="compact"
                      color="warning"
                      variant="flat"
                    >
                      {{ $t('setting.maintenance') }}
                    </v-chip>
                    <v-chip
                      v-else-if="tilesData.sbd"
                      density="compact"
                      color="error"
                      variant="flat"
                    >
                      {{ $t('no') }}
                    </v-chip>
                    <span v-else>-</span>
                    <v-chip
                      v-if="!isRemoteNode && tilesData.sbd?.running && !loading"
                      density="compact"
                      color="transparent"
                      style="cursor: pointer;"
                      @click="restartSingbox()"
                    >
                      <v-tooltip
                        activator="parent"
                        location="top"
                      >
                        {{ $t('actions.restartSb') }}
                      </v-tooltip>
                      <v-icon
                        icon="mdi-restart"
                        color="warning"
                      />
                    </v-chip>
                  </v-col>
                  <v-col cols="4">
                    {{ $t('main.info.memory') }}
                  </v-col>
                  <v-col cols="8">
                    <v-chip
                      v-if="tilesData.sbd?.stats?.Alloc"
                      density="compact"
                      color="primary"
                      variant="flat"
                    >
                      {{ HumanReadable.sizeFormat(tilesData.sbd?.stats?.Alloc) }}
                    </v-chip> 
                  </v-col>
                  <v-col cols="4">
                    {{ $t('main.info.threads') }}
                  </v-col>
                  <v-col cols="8">
                    <v-chip
                      v-if="tilesData.sbd?.stats?.NumGoroutine"
                      density="compact"
                      color="primary"
                      variant="flat"
                    >
                      {{ tilesData.sbd?.stats?.NumGoroutine }}
                    </v-chip>
                  </v-col>
                  <v-col cols="4">
                    {{ $t('main.info.uptime') }}
                  </v-col>
                  <v-col cols="8">
                    {{ HumanReadable.formatSecond(tilesData.sbd?.stats?.Uptime) }}
                  </v-col>
                  <v-col cols="4">
                    {{ $t('online') }}
                  </v-col>
                  <v-col cols="8">
                    <template v-if="!isRemoteNode && tilesData.sbd?.running">
                      <v-chip
                        v-if="Data().onlines.user"
                        density="compact"
                        color="primary"
                        variant="flat"
                      >
                        <v-tooltip
                          activator="parent"
                          location="top"
                          overflow="auto"
                        >
                          <span
                            style="font-weight: bold;"
                            v-text="$t('pages.clients')"
                          /><br>
                          <span
                            v-for="user in Data().onlines.user"
                            :key="user"
                          >{{ user }}<br></span>
                        </v-tooltip>
                        {{ Data().onlines.user?.length }}
                      </v-chip>
                      <v-chip
                        v-if="Data().onlines.inbound"
                        density="compact"
                        color="success"
                        variant="flat"
                      >
                        <v-tooltip
                          activator="parent"
                          location="top"
                          :text="$t('pages.inbounds')"
                        >
                          <span
                            style="font-weight: bold;"
                            v-text="$t('pages.inbounds')"
                          /><br>
                          <span
                            v-for="tag in Data().onlines.inbound"
                            :key="tag"
                          >{{ tag }}<br></span>
                        </v-tooltip>
                        {{ Data().onlines.inbound?.length }}
                      </v-chip>
                      <v-chip
                        v-if="Data().onlines.outbound"
                        density="compact"
                        color="info"
                        variant="flat"
                      >
                        <v-tooltip
                          activator="parent"
                          location="top"
                          :text="$t('pages.outbounds')"
                        >
                          <span
                            style="font-weight: bold;"
                            v-text="$t('pages.outbounds')"
                          /><br>
                          <span
                            v-for="o in Data().onlines.outbound"
                            :key="o"
                          >{{ o }}<br></span>
                        </v-tooltip>
                        {{ Data().onlines.outbound?.length }}
                      </v-chip>
                    </template>
                  </v-col>
                </v-row>
              </template>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </v-responsive>
  </v-container>
</template>

<script lang="ts" setup>
import HttpUtils from '@/plugins/httputil'
import { HumanReadable } from '@/plugins/utils'
import Data from '@/store/modules/data'
import Gauge from '@/components/tiles/Gauge.vue'
import History from '@/components/tiles/History.vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { i18n, locale } from '@/locales'
import LogVue from '@/layouts/modals/Logs.vue'
import Backup from '@/layouts/modals/Backup.vue'
import UsageStats from '@/layouts/modals/UsageStats.vue'

const loading = ref(false)
const menu = ref(false)
const menuItems = [
  { title: i18n.global.t('main.gauges'), value: [
    { title: i18n.global.t('main.gauge.cpu'), value: "g-cpu" },
    { title: i18n.global.t('main.gauge.mem'), value: "g-mem" },
    { title: i18n.global.t('main.gauge.dsk'), value: "g-dsk" },
    { title: i18n.global.t('main.gauge.swp'), value: "g-swp" },
    ]
  },
  { title: i18n.global.t('main.charts'), value: [
    { title: i18n.global.t('main.chart.cpu'), value: "h-cpu" },
    { title: i18n.global.t('main.chart.mem'), value: "h-mem" },
    { title: i18n.global.t('main.chart.net'), value: "h-net" },
    { title: i18n.global.t('main.chart.pnet'), value: "hp-net" },
    { title: i18n.global.t('main.chart.dio'), value: "h-dio" },
    ]
  },
  { title: i18n.global.t('main.infos'), value: [
    { title: i18n.global.t('main.info.sys'), value: "i-sys" },
    { title: i18n.global.t('main.info.sbd'), value: "i-sbd" },
    ]
  },
]

// What api/status answers with. The panel asks for only the sections it is
// showing, so a section is absent until its first reload; every reader below
// and in the template guards with ?. before it reaches in.
interface Usage {
  current: number
  total: number
}

interface NetUsage {
  recv: number
  sent: number
  precv: number
  psent: number
}

interface DiskIo {
  read: number
  write: number
}

interface SysInfo {
  hostName: string
  cpuType: string
  cpuCount: number
  ipv4: string[]
  ipv6: string[]
  appVersion: string
  // The linked sing-box module; absent from a binary built without module info
  coreVersion?: string
  bootTime: number
}

interface SingBoxInfo {
  running: boolean
  maintenance: boolean
  stats: {
    Alloc: number
    NumGoroutine: number
    Uptime: number
  }
}

interface TelemetryMeta {
  node: string
  watching: boolean
  updatedAt: number
}

interface NodeOption {
  title: string
  value: string
}

interface TilesData {
  cpu: number
  mem: Usage
  dsk: Usage
  swp: Usage
  net: NetUsage
  dio: DiskIo
  sys: SysInfo
  sbd: SingBoxInfo
  _meta?: TelemetryMeta
}

const tilesData = ref(<TilesData>{})
const selectedNode = ref('panel')
const viewKey = ref(0)
const nodeOptions = ref<NodeOption[]>([
  { title: locale.startsWith('zh') ? '本机面板' : 'Controller panel', value: 'panel' },
])
const isRemoteNode = computed(() => selectedNode.value !== 'panel')

const telemetryAgeSec = computed(() => {
  const ts = tilesData.value._meta?.updatedAt || 0
  if (!ts) return -1
  return Math.max(0, Math.floor(Date.now() / 1000) - ts)
})

const hasTelemetryData = computed(() => {
  const d = tilesData.value
  return Boolean(d._meta?.updatedAt) || d.cpu !== undefined || Boolean(d.mem || d.dsk || d.net || d.dio || d.sys || d.sbd)
})

const telemetryChipColor = computed(() => {
  if (!hasTelemetryData.value) return 'info'
  if (telemetryAgeSec.value > 30) return 'warning'
  return 'success'
})

const telemetryChipIcon = computed(() => {
  if (!hasTelemetryData.value) return 'mdi-timer-sand'
  if (telemetryAgeSec.value > 30) return 'mdi-clock-alert-outline'
  return 'mdi-access-point'
})

const telemetryChipText = computed(() => {
  const zh = locale.startsWith('zh')
  if (!hasTelemetryData.value) {
    return zh ? '正在唤醒节点按需采集（最多约 20 秒）…' : 'Waking node on-demand telemetry (up to ~20s)…'
  }
  if (telemetryAgeSec.value > 30) {
    return zh
      ? `节点数据已滞后（上次上报 ${HumanReadable.formatSecond(telemetryAgeSec.value)} 前）`
      : `Stale node telemetry (last reported ${HumanReadable.formatSecond(telemetryAgeSec.value)} ago)`
  }
  return zh
    ? `按需实时采集中 · ${telemetryAgeSec.value}s 前`
    : `Live on-demand telemetry · ${telemetryAgeSec.value}s ago`
})

const loadNodeOptions = async () => {
  const r = await HttpUtils.get<{
    nodes?: { ID: number; Spec: { Name: string } }[]
    local?: { name?: string; handoff?: boolean }
  }>('api/nodes')
  if (!r.success || !r.obj) return
  const opts: NodeOption[] = [
    { title: locale.startsWith('zh') ? '本机面板' : 'Controller panel', value: 'panel' },
  ]
  if (r.obj.local?.handoff) {
    opts.push({
      title: r.obj.local.name || (locale.startsWith('zh') ? '本机节点' : 'Local node'),
      value: 'local',
    })
  }
  for (const n of r.obj.nodes ?? []) {
    opts.push({
      title: n.Spec.Name,
      value: `remote:${n.ID}`,
    })
  }
  nodeOptions.value = opts
  if (!opts.some(o => o.value === selectedNode.value)) {
    selectedNode.value = 'panel'
  }
}

const switchNode = async () => {
  tilesData.value = <TilesData>{}
  viewKey.value++
  if (Data().reloadItems.length > 0) {
    await reloadData()
  }
}

const reloadItems = computed({
  get() { return Data().reloadItems },
  set(v:string[]) {
    if (Data().reloadItems.length == 0 && v.length>0) startTimer()
    if (Data().reloadItems.length > 0 && v.length == 0) stopTimer()
    Data().reloadItems = v
    if (v.length > 0) localStorage.setItem("reloadItems", v.join(','))
    else localStorage.removeItem("reloadItems")
  }
})

const reloadData = async () => {
  const request = [...new Set(reloadItems.value.map(r => r.split('-')[1]))]
  if (tilesData.value?.sys?.appVersion) request.filter(r => r != 'sys')
  const params: Record<string, string> = { r: request.join(',') }
  if (isRemoteNode.value) params.node = selectedNode.value
  const reqNode = selectedNode.value
  const data = await HttpUtils.get<TilesData>('api/status', params)
  if (data.success && reqNode === selectedNode.value) {
    tilesData.value = data.obj
  }
}

const reloadSys = async () => {
  const params: Record<string, string> = { r: 'sys' }
  if (isRemoteNode.value) params.node = selectedNode.value
  const reqNode = selectedNode.value
  const data = await HttpUtils.get<TilesData>('api/status', params)
  if (data.success && reqNode === selectedNode.value) {
    tilesData.value.sys = data.obj.sys
    if (data.obj._meta) tilesData.value._meta = data.obj._meta
  }
}

// The next poll is scheduled only once the previous one has answered. A fixed
// interval fired again while a slow api/status was still in flight, and the
// duplicate cancelled it. The generation stops a poll that was in flight
// across stopTimer/startTimer from starting a second chain.
let timerId: ReturnType<typeof setTimeout> | null = null
let pollGen = 0

const startTimer = () => {
  const gen = ++pollGen
  const tick = () => {
    timerId = setTimeout(async () => {
      await reloadData()
      if (gen === pollGen) tick()
    }, 2000)
  }
  tick()
}

const stopTimer = () => {
  pollGen++
  if (timerId) {
    clearTimeout(timerId)
    timerId = null
  }
}

onMounted(async () => {
  loading.value = true
  void loadNodeOptions()
  if (Data().reloadItems.length != 0) {
    await reloadData()
    startTimer()
  }
  loading.value = false
})

onBeforeUnmount(() => {
  stopTimer()
})

const logModal = ref({ visible: false })

const backupModal = ref({ visible: false })

const usageStatsModal = ref({ visible: false })

const restartSingbox = async () => {
  loading.value = true
  await HttpUtils.post('api/restartSb',{})
  loading.value = false
}
</script>
