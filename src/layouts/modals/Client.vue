<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="800"
  >
    <v-card
      class="rounded-lg"
      :loading="loading"
    >
      <v-card-title>
        {{ $t('actions.' + title) + " " + $t('objects.client') }}
      </v-card-title>
      <v-divider />
      <v-skeleton-loader
        v-if="loading"
        class="mx-auto border"
        width="95%"
        type="card, text, divider, list-item-two-line"
      />
      <v-card-text style="padding: 0 16px; overflow-y: scroll;">
        <v-container
          style="padding: 0;"
          :hidden="loading"
        >
          <v-tabs
            v-model="tab"
            align-tabs="center"
          >
            <v-tab value="t1">
              {{ $t('client.basics') }}
            </v-tab>
            <v-tab value="t2">
              {{ $t('client.config') }}
            </v-tab>
            <v-tab value="t3">
              {{ $t('client.links') }}
            </v-tab>
          </v-tabs>
          <v-window v-model="tab">
            <v-window-item value="t1">
              <v-row>
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-switch
                    v-model="client.enable"
                    color="primary"
                    :label="$t('enable')"
                    hide-details
                  />
                </v-col>
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-combobox
                    v-model="client.group"
                    :items="groups"
                    :label="$t('client.group')"
                    hide-details
                  />
                </v-col>
              </v-row>
              <v-row>
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-text-field
                    v-model="client.name"
                    :label="$t('client.name')"
                    hide-details
                  />
                </v-col>
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-text-field
                    v-model="client.desc"
                    :label="$t('client.desc')"
                    hide-details
                  />
                </v-col>
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-text-field
                    v-model="client.remark"
                    :label="$t('client.remark')"
                    hide-details
                  />
                </v-col>
              </v-row>
              <v-row>
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-text-field
                    v-model.number="Volume"
                    type="number"
                    min="0"
                    :label="$t('stats.volume')"
                    suffix="GiB"
                    hide-details
                  />
                </v-col>
                <v-col
                  v-if="!(client.delayStart && !client.autoReset)"
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <DatePick
                    :expiry="expDate"
                    @submit="setDate"
                  />
                </v-col>
                <v-col
                  v-if="client.autoReset || client.delayStart"
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-text-field
                    v-model.number="resetDays"
                    type="number"
                    min="1"
                    :label="$t('client.resetDays')"
                    hide-details
                  />
                </v-col>
              </v-row>
              <v-row>
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-switch
                    v-model="delayStart"
                    color="primary"
                    :disabled="client.up+client.down>0"
                    :label="$t('client.delayStart')"
                    hide-details
                  />
                </v-col>
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-switch
                    v-model="autoReset"
                    color="primary"
                    :label="$t('client.autoReset')"
                    hide-details
                  />
                </v-col>
              </v-row>
              <v-row v-if="id > 0">
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                  class="d-flex flex-column"
                >
                  <div class="d-flex justify-space-between align-center">
                    <div>
                      {{ $t('stats.usage') }}: {{ total }}<sup
                        v-if="percent>0"
                        dir="ltr"
                      >({{ percent }}%)</sup>
                    </div>
                    <v-btn
                      :aria-label="$t('reset')"
                      density="compact"
                      variant="text"
                      icon="mdi-restore"
                      @click="resetUsage"
                    >
                      <v-tooltip
                        activator="parent"
                        location="top"
                      >
                        {{ $t('reset') }}
                      </v-tooltip>
                      <v-icon />
                    </v-btn>
                  </div>
                  <v-progress-linear
                    v-if="client.volume>0"
                    v-model="percent"
                    :color="percentColor"
                    bottom
                  />
                </v-col>
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-icon
                    icon="mdi-upload"
                    color="warning"
                  /><span class="text-warning">{{ up }}</span>
                  / 
                  <v-icon
                    icon="mdi-download"
                    color="success"
                  /><span class="text-success">{{ down }}</span>
                </v-col>
              </v-row>
              <v-row v-if="id >0 && client.autoReset">
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <div class="text-medium-emphasis">
                    {{ $t('client.nextReset') }}
                  </div>
                  <div dir="ltr">
                    {{ nextResetFormatted }}
                  </div>
                </v-col>
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <div class="text-medium-emphasis">
                    {{ $t('main.stats.totalUsage') }}
                  </div>
                  <div>
                    <v-icon
                      icon="mdi-upload"
                      color="warning"
                    /><span class="text-warning">{{ totalUp }}</span>
                    /
                    <v-icon
                      icon="mdi-download"
                      color="success"
                    /><span class="text-success">{{ totalDown }}</span>
                  </div>
                </v-col>
              </v-row>
              <AccessPicker v-if="catalog" v-model="grantKeys" :catalog="catalog" :original="catalog.Selected[id]" />
              <template v-else>
                <div v-if="groupedInbounds.length" class="mt-3">
                  <div class="d-flex align-center mb-2">
                    <span class="text-subtitle-2">{{ $t('client.inboundTags') }}</span>
                    <v-spacer />
                    <v-btn size="small" variant="text" @click="setAllInbounds">{{ $t('all') }}</v-btn>
                  </div>
                  <div v-for="group in groupedInbounds" :key="group.key" class="d-flex flex-wrap align-center ga-2 py-2 border-b">
                    <strong class="mr-2">{{ group.name }}</strong>
                    <v-chip
                      v-for="item in group.items"
                      :key="item.value"
                      filter
                      :model-value="true"
                      :color="clientInbounds.includes(item.value) ? 'primary' : undefined"
                      :variant="clientInbounds.includes(item.value) ? 'tonal' : 'outlined'"
                      :prepend-icon="clientInbounds.includes(item.value) ? 'mdi-check' : 'mdi-plus'"
                      :aria-pressed="clientInbounds.includes(item.value)"
                      @click="toggleInbound(item.value)"
                    >
                      {{ item.title }}
                    </v-chip>
                  </div>
                </div>
                <v-row v-else>
                  <v-col>
                    <v-select
                      v-model="clientInbounds"
                      :items="inboundTags"
                      :label="$t('client.inboundTags')"
                      clearable
                      multiple
                      chips
                      hide-details
                    >
                      <template #append>
                        <v-icon
                          v-tooltip:top="$t('all')"
                          :aria-label="$t('all')"
                          icon="mdi-set-all"
                          @click="setAllInbounds"
                        />
                      </template>
                    </v-select>
                  </v-col>
                </v-row>
              </template>
              <v-alert v-if="grantError" class="mt-4" type="error" variant="tonal">
                {{ zh ? '授权信息加载失败，请重新打开用户编辑窗口。' : 'Could not load access. Reopen the client editor.' }}
              </v-alert>
              <v-select
                v-else-if="!catalog && grants.length"
                v-model="selectedNodes"
                class="mt-4"
                :items="nodeItems"
                :label="zh ? '远程节点' : 'Remote nodes'"
                :hint="nodeHint"
                persistent-hint
                multiple
                chips
                closable-chips
                clearable
              >
                <template #append>
                  <v-icon
                    v-tooltip:top="$t('all')"
                    :aria-label="zh ? '全选启用的远程节点' : 'Select all enabled remote nodes'"
                    :disabled="!remoteProtocols.reality && !remoteProtocols.hy2"
                    icon="mdi-set-all"
                    @click="setAllNodes"
                  />
                </template>
              </v-select>
            </v-window-item>
            <v-window-item value="t2">
              <v-row>
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-btn
                    variant="tonal"
                    @click="shuffle()"
                  >
                    {{ $t('reset') + ' - ' + $t('all') }}<v-icon icon="mdi-refresh" />
                  </v-btn>
                </v-col>
              </v-row>
              <v-row
                v-for="key in Object.keys(clientConfig)"
                :key="key"
              >
                <v-col
                  cols="12"
                  md="3"
                  align="end"
                  align-self="center"
                >
                  {{ key }}
                  <v-icon
                    v-tooltip:top="$t('reset')"
                    :aria-label="$t('reset')"
                    icon="mdi-refresh"
                    @click="shuffle(key)"
                  />
                </v-col>
                <v-col>
                  <v-text-field
                    v-if="clientConfig[key].password != undefined"
                    v-model="clientConfig[key].password"
                    label="Password"
                    hide-details
                  />
                  <v-text-field
                    v-if="clientConfig[key].uuid != undefined"
                    v-model="clientConfig[key].uuid"
                    label="UUID"
                    hide-details
                  />
                  <v-text-field
                    v-if="key == 'vless'"
                    v-model="clientConfig[key].flow"
                    label="Flow"
                    hide-details
                  />
                  <v-text-field
                    v-if="key == 'hysteria'"
                    v-model="clientConfig[key].auth_str"
                    label="Auth"
                    hide-details
                  />
                  <v-text-field
                    v-if="key == 'snell'"
                    v-model="clientConfig[key].userkey"
                    label="User Key"
                    hide-details
                  />
                </v-col>
              </v-row>
            </v-window-item>
            <v-window-item value="t3">
              <v-row
                v-for="(lnk, index) in links"
                :key="index"
              >
                <v-col cols="auto">
                  {{ index + 1 }}
                </v-col>
                <v-col style="direction: ltr; overflow-y: hidden;">
                  {{ lnk.uri }}
                </v-col>
              </v-row>
              <v-row>
                <v-col>
                  <v-btn
                    color="primary"
                    @click="extLinks.push({ type: 'external', uri: ''})"
                  >
                    {{ $t('actions.add') }} {{ $t('client.external') }}
                  </v-btn>
                </v-col>
              </v-row>
              <v-row
                v-for="(lnk, index) in extLinks"
                :key="index"
              >
                <v-col>
                  <v-text-field
                    v-model="lnk.uri"
                    dir="ltr"
                    :label="$t('client.external') + ' ' + (index+1)"
                    append-icon="mdi-delete"
                    placeholder="<protocol>://<data>"
                    @click:append="extLinks.splice(index,1)"
                  />
                </v-col>
              </v-row>
              <v-row>
                <v-col>
                  <v-btn
                    color="primary"
                    @click="subLinks.push({ type: 'sub', uri: ''})"
                  >
                    {{ $t('actions.add') }} {{ $t('client.sub') }}
                  </v-btn>
                </v-col>
              </v-row>
              <v-row
                v-for="(lnk, index) in subLinks"
                :key="index"
              >
                <v-col>
                  <v-text-field
                    v-model="lnk.uri"
                    dir="ltr"
                    :label="$t('client.sub') + ' ' + (index+1)"
                    append-icon="mdi-delete"
                    placeholder="http[s]://<domain>[:]<port>/<path>"
                    @click:append="subLinks.splice(index,1)"
                  />
                </v-col>
              </v-row>
            </v-window-item>
          </v-window>
        </v-container>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn
          color="primary"
          variant="outlined"
          @click="closeModal"
        >
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn
          color="primary"
          variant="tonal"
          :loading="loading"
          :disabled="loading || grantError"
          @click="saveChanges"
        >
          {{ $t('actions.save') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script lang="ts">
import { createClient, randomConfigs, updateConfigs, Link, shuffleConfigs } from '@/types/clients'
import AccessPicker from '@/components/AccessPicker.vue'
import type { AccessCatalog } from '@/types/access'
import DatePick from '@/components/DateTime.vue'
import { HumanReadable } from '@/plugins/utils'
import Data from '@/store/modules/data'
import HttpUtils from '@/plugins/httputil'
import { grantsFor, changedGrants, type AssignmentNode, type GrantRow } from '@/types/remoteAccess'
import { locale } from '@/locales'
import type { PropType } from 'vue'

// The per-protocol credentials of a client. The type is internal to
// @/types/clients, so it is taken from what builds one.
type ClientConfig = ReturnType<typeof randomConfigs>

// An inbound the client can be attached to, as the parent lists them.
interface InboundTag {
  title: string
  value: number
}

export default {
  components: { DatePick, AccessPicker },
  props: {
    visible: { type: Boolean, required: true },
    id: { type: Number, required: true },
    inboundTags: { type: Array as PropType<InboundTag[]>, required: true },
    groups: { type: Array as PropType<string[]>, required: true },
  },
  emits: ['close'],
  data() {
    return {
      zh: locale.startsWith('zh'),
      catalog: null as AccessCatalog | null,
      grantKeys: [] as string[],
      usageResetRequested: false,
      grants: [] as GrantRow[],
      allNodes: [] as { ID: number; Name?: string; Enabled?: boolean; Spec?: { Name?: string; Enabled?: boolean } | null }[],
      selectedNodes: [] as number[],
      initialProtocols: { reality: false, hy2: false },
      grantError: false,
      loadSeq: 0,
      beforeEdit: '',
      client: createClient(),
      title: "add",
      loading: false,
      tab: "t1",
      clientConfig: <ClientConfig>{},
      links: <Link[]>[],
      extLinks: <Link[]>[],
      subLinks: <Link[]>[],
    }
  },
  computed: {
    remoteProtocols() {
      const { inbounds, tlsConfigs } = Data()
      const selected = inbounds.filter(i => this.client.inbounds.includes(i.id))
      return {
        reality: selected.some(i => i.type === 'vless' && i.tls_id > 0 &&
          tlsConfigs.some(t => t.id === i.tls_id && t.server?.reality?.enabled)),
        hy2: selected.some(i => i.type === 'hysteria2'),
      }
    },
    effectiveGrants(): GrantRow[] {
      const { reality, hy2 } = this.remoteProtocols
      const changed = reality !== this.initialProtocols.reality || hy2 !== this.initialProtocols.hy2
      return this.grants.map(row => {
        if (!this.selectedNodes.includes(row.id)) return { ...row, reality: false, hy2: false }
        // Preserve per-node exceptions until the inbound protocol set changes.
        if (!changed && (row.reality || row.hy2)) return row
        return { ...row, reality, hy2 }
      })
    },
    nodeItems() {
      const { reality, hy2 } = this.remoteProtocols
      return this.effectiveGrants.map(row => {
        const selected = this.selectedNodes.includes(row.id)
        let title = row.name
        if (!row.enabled) title += this.zh ? '（已停用）' : ' (disabled)'
        if (selected && (row.reality !== reality || row.hy2 !== hy2)) {
          title += ' · ' + [row.reality && 'Reality', row.hy2 && 'Hysteria2'].filter(Boolean).join(' / ')
        }
        const disabled = !selected && !reality && !hy2 && !row.initial.reality && !row.initial.hy2
        return { value: row.id, title, props: { disabled } }
      })
    },
    nodeHint(): string {
      const { reality, hy2 } = this.remoteProtocols
      if (!reality && !hy2) {
        if (this.selectedNodes.length && (this.initialProtocols.reality || this.initialProtocols.hy2)) {
          return this.zh ? '未选择支持的入站，保存后将取消所选节点的授权。' : 'Saving without a supported inbound revokes access to the selected nodes.'
        }
        return this.zh ? '请先选择 VLESS Reality 或 Hysteria2 入站。' : 'Select a VLESS Reality or Hysteria2 inbound first.'
      }
      return this.zh ? '节点协议跟随入站标签，保存后自动同步'
        : 'Node protocols follow inbound tags and sync after saving.'
    },
    groupedInbounds() {
      const storeInbounds = Data().inbounds ?? []
      if (!this.allNodes.some(n => !n.Spec) || !this.inboundTags.length) return []
      const nodeById = new Map(this.allNodes.map(n => [n.ID, n.Name || n.Spec?.Name || `#${n.ID}`]))
      const groups = new Map<number, { key: number; name: string; items: { value: number; title: string }[] }>()
      for (const item of this.inboundTags as { value: number; title: string }[]) {
        const inb = storeInbounds.find(i => i.id === item.value)
        const nodeId = inb?.node_id ?? 0
        if (!groups.has(nodeId)) {
          groups.set(nodeId, {
            key: nodeId,
            name: nodeId === 0 ? (this.zh ? '本机 / 默认' : 'Local / Default') : (nodeById.get(nodeId) ?? `#${nodeId}`),
            items: [],
          })
        }
        groups.get(nodeId)!.items.push(item)
      }
      return Array.from(groups.values()).sort((a, b) => a.key - b.key)
    },
    clientInbounds: {
      get() { return this.client.inbounds.length>0 ? [...this.client.inbounds].sort() : [] },
      set(v:number[]) { this.client.inbounds = v.length == 0 ?  [] : v.sort() }
    },
    expDate: {
      get() { return this.client.expiry},
      set(v:number) { this.client.expiry = v }
    },
    Volume: {
      get() { return this.client.volume == 0 ? 0 : (this.client.volume / (1024 ** 3)) },
      set(v:number) { this.client.volume = v > 0 ? v*(1024 ** 3) : 0 }
    },
    delayStart: {
      get() { return this.client.delayStart?? false },
      set(v:boolean) {
        this.client.delayStart = v
        this.client.resetDays = v ? 1 : 0
        if (v && !this.autoReset) this.client.expiry = 0
      }
    },
    autoReset: {
      get() { return this.client.autoReset?? false },
      set(v:boolean) {
        this.client.autoReset = v
        this.client.resetDays = v ? 1 : 0
        if (!v) this.client.nextReset = 0
      }
    },
    resetDays: {
      get() { return this.client.resetDays?? 1 },
      set(v:number|null) {
        if (!v) v = 1
        if (this.client.nextReset && this.client.nextReset > 0) {
          this.client.nextReset += (v-(this.client.resetDays?? 0))*24*60*60
        }
        this.client.resetDays = v
      }
    },
    up() :string { return HumanReadable.sizeFormat(this.client.up) },
    down() :string { return HumanReadable.sizeFormat(this.client.down) },
    total() :string { return HumanReadable.sizeFormat(this.client.down + this.client.up) },
    totalUp() :string { return HumanReadable.sizeFormat((this.client.totalUp ?? 0) + this.client.up) },
    totalDown() :string { return HumanReadable.sizeFormat((this.client.totalDown ?? 0) + this.client.down) },
    nextResetFormatted() :string {
      const ts = this.client.nextReset?? 0
      if (ts == 0) return '-'
      const date = new Date(ts*1000)
      return date.toLocaleString(locale)
    },
    percent() :number { return this.client.volume>0 ? Math.round((this.client.up + this.client.down) *100 / this.client.volume) : 0 },
    percentColor() :string { return (this.client.up+this.client.down) >= this.client.volume ? 'error' : this.percent>90 ? 'warning' : 'success' },
  },
  watch: {
    visible(newValue) {
      if (newValue) {
        this.updateData(this.$props.id)
      }
    },
  },
  methods: {
    formSnapshot() {
      return JSON.stringify([this.client, this.clientConfig, this.extLinks, this.subLinks])
    },
    async updateData(id: number) {
      const seq = ++this.loadSeq
      this.loading = true
      this.grantError = false
      this.catalog = null
      this.grantKeys = []
      this.usageResetRequested = false
      this.grants = []
      this.tab = "t1"
      try {
        const result = await HttpUtils.get<{nodes: AssignmentNode[]; access?: AccessCatalog}>('api/nodes')
        const user = id > 0 ? await Data().loadClients(id) : createClient()
        if (seq !== this.loadSeq || id !== this.id || !this.visible) return
        if (!result.success || !Array.isArray(result.obj?.nodes) || (id > 0 && user.id !== id)) {
          this.grantError = true
          return
        }
        this.client = createClient(user)
        this.title = id > 0 ? "edit" : "add"
        this.clientConfig = id > 0 ? <ClientConfig>this.client.config : randomConfigs('client')
        this.links = this.client.links?.filter(l => l.type === 'local') ?? []
        this.extLinks = this.client.links?.filter(l => l.type === 'external') ?? []
        this.subLinks = this.client.links?.filter(l => l.type === 'sub') ?? []
        this.catalog = result.obj.access ?? null
        this.grantKeys = [...(this.catalog?.Selected[id] ?? [])]
        this.allNodes = result.obj.nodes as { ID: number; Name?: string; Enabled?: boolean; Spec?: { Name?: string; Enabled?: boolean } | null }[]
        const legacyNodes = result.obj.nodes.filter(n => !!n.Spec)
        this.grants = grantsFor(legacyNodes, id)
        this.initialProtocols = this.remoteProtocols
        this.selectedNodes = this.grants.filter(r => r.reality || r.hy2).map(r => r.id)
        this.beforeEdit = this.formSnapshot()
      } catch {
        if (seq === this.loadSeq) this.grantError = true
      } finally {
        if (seq === this.loadSeq) this.loading = false
      }
    },
    closeModal() {
      this.loadSeq++
      this.grants = []
      this.$emit('close')
    },
    async saveChanges() {
      if (!this.visible || this.loading || this.grantError || (this.id > 0 && this.client.id !== this.id)) return
      const remoteAccess = changedGrants(this.effectiveGrants)
      if (!this.catalog && !this.usageResetRequested && this.id > 0 && remoteAccess.length && this.beforeEdit === this.formSnapshot()) {
        this.loading = true
        try {
          if (await Data().save('clients', 'edit', {id:this.id, remoteOnly:true, remoteAccess})) this.closeModal()
        } finally { this.loading = false }
        return
      }
      // check duplicate name
      const isDuplicateName = Data().checkClientName(this.$props.id, this.client.name)
      if (isDuplicateName) return

      // check if delayStart is true and autoReset is false, set expiry to 0
      if (this.client.delayStart && !this.client.autoReset) this.client.expiry = 0

      // save data
      this.loading = true
      this.client.config = updateConfigs(this.clientConfig, this.client.name)
      this.client.links = [
                        ...this.extLinks.filter(l => l.uri != ''),
                        ...this.subLinks.filter(l => l.uri != '')]
      const success = await Data().save("clients", this.$props.id == 0 ? "new" : "edit", { ...this.client, resetUsage: this.usageResetRequested, ...(this.catalog ? { grantKeys: this.grantKeys, grantVersion: this.catalog.Version } : { remoteAccess }) })
      if (success) this.closeModal()
      this.loading = false
    },
    toggleInbound(inboundId: number) {
      this.clientInbounds = this.clientInbounds.includes(inboundId)
        ? this.clientInbounds.filter(i => i !== inboundId)
        : [...this.clientInbounds, inboundId]
    },
    setDate(newDate:number){
      this.client.expiry = newDate
    },
    setAllNodes() {
      if (!this.remoteProtocols.reality && !this.remoteProtocols.hy2) return
      this.selectedNodes = this.grants
        .filter(row => row.enabled || this.selectedNodes.includes(row.id))
        .map(row => row.id)
    },
    setAllInbounds(){
      this.client.inbounds = this.inboundTags.map(i => i.value).sort()
    },
    shuffle(k?:string) {
      shuffleConfigs(this.clientConfig, k)
    },
    resetUsage(){
      this.usageResetRequested = true
      this.client.totalUp = (this.client.totalUp ?? 0) + this.client.up
      this.client.totalDown = (this.client.totalDown ?? 0) + this.client.down
      this.client.up = 0
      this.client.down = 0
    }
  },
}

</script>