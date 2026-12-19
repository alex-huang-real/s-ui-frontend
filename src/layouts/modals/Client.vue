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
              <v-row>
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
              <v-alert v-if="grantError" class="mt-4" type="error" variant="tonal">
                {{ zh ? '授权信息加载失败，请重新打开用户编辑窗口。' : 'Could not load access. Reopen the client editor.' }}
              </v-alert>
              <section v-else-if="grants.length" class="mt-5">
                <h4 class="text-subtitle-1 font-weight-medium">{{ zh ? '远程服务器授权' : 'Remote node access' }}</h4>
                <v-table density="compact">
                  <thead><tr>
                    <th>{{ zh ? '服务器' : 'Node' }}</th>
                    <th class="text-center">Reality</th>
                    <th class="text-center">Hysteria2</th>
                  </tr></thead>
                  <tbody>
                    <tr v-for="row in grants" :key="row.id">
                      <td>{{ row.name }}
                        <v-chip v-if="!row.enabled" size="x-small">{{ zh ? '已停用' : 'Disabled' }}</v-chip>
                      </td>
                      <td v-for="protocol in grantProtocols" :key="protocol">
                        <div class="d-flex justify-center">
                          <v-checkbox-btn v-model="row[protocol]" class="flex-grow-0"
                            :aria-label="row.name + ' ' + (protocol === 'hy2' ? 'Hysteria2' : 'Reality')" />
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </v-table>
                <p class="text-caption text-medium-emphasis mt-1">
                  {{ zh ? '保存后由远程服务器同步，新增授权在确认后加入原订阅。' : 'New access appears in the existing subscription after node confirmation.' }}
                </p>
              </section>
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
  components: { DatePick },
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
      grants: [] as GrantRow[],
      grantProtocols: ['reality', 'hy2'] as const,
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
      this.grants = []
      this.tab = "t1"
      try {
        const [user, result] = await Promise.all([
          id > 0 ? Data().loadClients(id) : Promise.resolve(createClient()),
          HttpUtils.get<{nodes: AssignmentNode[]}>('api/nodes')
        ])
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
        this.grants = grantsFor(result.obj.nodes, id)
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
      const remoteAccess = changedGrants(this.grants)
      if (this.id > 0 && remoteAccess.length && this.beforeEdit === this.formSnapshot()) {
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
      const success = await Data().save("clients", this.$props.id == 0 ? "new" : "edit", { ...this.client, remoteAccess })
      if (success) this.closeModal()
      this.loading = false
    },
    setDate(newDate:number){
      this.client.expiry = newDate
    },
    setAllInbounds(){
      this.client.inbounds = this.inboundTags.map(i => i.value).sort()
    },
    shuffle(k?:string) {
      shuffleConfigs(this.clientConfig, k)
    },
    resetUsage(){
      this.client.totalUp = (this.client.totalUp ?? 0) + this.client.up
      this.client.totalDown = (this.client.totalDown ?? 0) + this.client.down
      this.client.up = 0
      this.client.down = 0
    }
  },
}

</script>