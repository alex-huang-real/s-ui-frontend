<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="400"
  >
    <v-card
      id="qrcode-modal"
      class="rounded-lg"
      :loading="loading || resetting"
    >
      <v-card-title>
        <v-row>
          <v-col>QrCode</v-col>
          <v-spacer />
          <v-col cols="auto">
            <v-icon
              :aria-label="$t('actions.close')"
              icon="mdi-close-box"
              @click="$emit('close')"
            />
          </v-col>
        </v-row>
      </v-card-title>
      <v-divider />
      <v-skeleton-loader
        v-if="loading || resetting"
        class="mx-auto border"
        width="80%"
        type="text, image, divider, text, image"
      />
      <v-card-text
        v-else
        style="overflow-y: auto; padding: 0"
      >
        <v-tabs
          v-model="tab"
          density="compact"
          fixed-tabs
          align-tabs="center"
        >
          <v-tab value="sub">
            {{ $t('setting.sub') }}
          </v-tab>
          <v-tab value="link">
            {{ $t('client.links') }}
          </v-tab>
        </v-tabs>
        <v-window
          v-model="tab"
          style="margin-top: 10px;"
        >
          <v-window-item value="sub">
            <div
              v-if="client"
              class="text-center mb-3"
            >
              <v-btn
                color="warning"
                variant="tonal"
                @click="resetToken"
              >
                {{ $t('actions.resetSubToken') }}
              </v-btn>
            </div>
            <v-alert
              v-if="!subscriptionLinks.length"
              type="warning"
              variant="tonal"
              class="ma-3"
            >
              {{ $t('client.subscriptionUnavailable') }}
            </v-alert>
            <v-row
              v-for="link in subscriptionLinks"
              :key="link.title"
            >
              <v-col style="text-align: center;">
                <v-chip>{{ link.title }}</v-chip><br>
                <QrcodeVue
                  :value="link.url"
                  :size="size"
                  :margin="1"
                  :style="{ borderRadius: '1rem', cursor: link.copy ? 'copy' : 'default' }"
                  @click="link.copy && copyToClipboard(link.url)"
                />
              </v-col>
            </v-row>
          </v-window-item>
          <v-window-item value="link">
            <v-row
              v-for="(l, index) in clientLinks"
              :key="index"
            >
              <v-col style="text-align: center;">
                <v-chip>{{ l.remark?? $t('client.' + l.type) }}</v-chip><br>
                <QrcodeVue
                  :value="l.uri"
                  :size="size"
                  :margin="1"
                  style="border-radius: .5rem; cursor: copy;"
                  @click="copyToClipboard(l.uri)"
                />
              </v-col>
            </v-row>
          </v-window-item>
        </v-window>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script lang="ts">
import QrcodeVue from 'qrcode.vue'
import Data from '@/store/modules/data'
import Clipboard from 'clipboard'
import { i18n } from '@/locales'
import { push } from 'notivue'
import type { ClientSubscription } from '@/types/clients'
import { subscriptionUrl } from '@/plugins/subscriptionUrl'

export default {
  components: { QrcodeVue },
  props: {
    id: { type: Number, required: true },
    visible: { type: Boolean, required: true },
  },
  emits: ['close'],
  data() {
    return {
      tab: "sub",
      client: null as ClientSubscription | null,
      loading: false,
      resetting: false,
      loadVersion: 0,
    }
  },
  computed: {
    visibleId() {
      return this.visible ? this.id : null
    },
    subscriptionLinks() {
      if (!this.client) return []
      const { name, subToken } = this.client
      const base = Data().subURI
      const plain = subscriptionUrl(base, name, subToken)
      const json = subscriptionUrl(base, name, subToken, 'json')
      const clash = subscriptionUrl(base, name, subToken, 'clash')
      const happ = subscriptionUrl(base, name, subToken, 'happ')
      if (!plain || !json || !clash || !happ) return []
      return [
        { title: this.$t('setting.sub'), url: plain, copy: true },
        { title: this.$t('setting.jsonSub'), url: json, copy: true },
        { title: this.$t('setting.clashSub'), url: clash, copy: true },
        { title: 'SING-BOX (scan only)', url: 'sing-box://import-remote-profile?url=' + encodeURIComponent(json) + '#' + encodeURIComponent(name), copy: false },
        // Happ takes the full URL as-is after happ://add/.
        { title: 'HAPP (scan only)', url: 'happ://add/' + happ, copy: false },
        { title: 'GHOSTLANE (scan only)', url: 'ghostlane://add/' + plain, copy: false },
      ]
    },
    clientLinks() {
      return this.client?.links ?? []
    },
    size() {
      if (window.innerWidth > 380) return 300
      if (window.innerWidth > 330) return 280
      return 250
    }
  },
  watch: {
    visibleId: {
      immediate: true,
      handler() {
        this.tab = 'sub'
        void this.load()
      },
    },
  },
  methods: {
    async load() {
      const version = ++this.loadVersion
      this.client = null
      this.loading = false
      const id = this.visibleId
      if (id === null) return
      this.loading = true
      try {
        const client = await Data().loadClientSubscription(id)
        if (version === this.loadVersion) this.client = client
      } finally {
        if (version === this.loadVersion) this.loading = false
      }
    },
    async resetToken() {
      const id = this.visibleId
      if (id === null || !this.client || this.resetting || !window.confirm(this.$t('client.confirmResetSubToken'))) return
      const version = this.loadVersion
      this.resetting = true
      let subToken: string | null = null
      try {
        subToken = await Data().resetSubToken(id)
      } catch {
        push.error({ title: this.$t('failed') })
      }
      try {
        if (this.visibleId === id) {
          if (subToken && version !== this.loadVersion) {
            await this.load()
          } else {
            // A failed response can arrive before the server commits the
            // reset. Discard any read started before its outcome was known.
            ++this.loadVersion
            this.loading = false
            if (this.client) this.client = { ...this.client, subToken: subToken ?? '' }
          }
        }
      } finally {
        this.resetting = false
      }
    },
    copyToClipboard(txt:string) {
      const hiddenButton = document.createElement('button')
      hiddenButton.className = 'clipboard-btn'
      document.body.appendChild(hiddenButton)

      const clipboard = new Clipboard('.clipboard-btn', {
        text: () => txt,
        container: document.getElementById('qrcode-modal')?? undefined
      });

      clipboard.on('success', () => {
        clipboard.destroy()
        push.success({
          message: i18n.global.t('success') + ": " + i18n.global.t('copyToClipboard'),
          duration: 5000,
        })
      })

      clipboard.on('error', () => {
        clipboard.destroy()
        push.error({
          message: i18n.global.t('failed') + ": " + i18n.global.t('copyToClipboard'),
          duration: 5000,
        })
      })

      // Perform click on hidden button to trigger copy
      hiddenButton.click()
      document.body.removeChild(hiddenButton)
    }
  }
}
</script>
