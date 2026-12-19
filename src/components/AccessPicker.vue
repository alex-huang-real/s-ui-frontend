<template>
  <div class="mt-3">
    <div class="d-flex align-center mb-2">
      <span class="text-subtitle-2">{{ zh ? '节点与入站授权' : 'Server access' }}</span>
      <v-spacer />
      <v-btn size="small" variant="text" @click="advanced = !advanced">
        {{ advanced ? (zh ? '按节点选择' : 'By server') : (zh ? '精确选择' : 'Exact routes') }}
      </v-btn>
    </div>
    <v-autocomplete v-if="advanced" v-model="keys" :items="items" multiple chips closable-chips clearable
      :label="zh ? '选择具体入站' : 'Select routes'" hide-details />
    <template v-else>
      <div v-for="server in catalog.Servers" :key="server.Key" class="d-flex flex-wrap align-center ga-2 py-2 border-b">
        <strong class="mr-2">{{ server.Name }}</strong>
        <span v-if="!server.Enabled" class="text-caption">{{ zh ? '已停用' : 'Disabled' }}</span>
        <span v-if="!routes(server.Key).length" class="text-caption text-medium-emphasis">
          {{ zh ? '无可用入站' : 'No configured routes' }}
        </span>
        <v-chip v-for="r in routes(server.Key)" :key="r.Key" filter
          :model-value="true" :color="keys.includes(r.Key) ? 'primary' : undefined"
          :variant="keys.includes(r.Key) ? 'tonal' : 'outlined'"
          :prepend-icon="keys.includes(r.Key) ? 'mdi-check' : 'mdi-plus'"
          :aria-pressed="keys.includes(r.Key)" @click="toggle(r.Key)">
          {{ label(r) }}
        </v-chip>
      </div>
    </template>
    <div v-if="!bulk" class="mt-2 text-caption">
      <div v-for="part in preview" :key="part.title" :class="part.color">
        {{ part.title }} · {{ part.names.join('、') }}
      </div>
    </div>
    <div v-if="unavailable.length" class="mt-1 text-caption text-warning">
      {{ zh ? '已停用，保留授权但暂不生效' : 'Disabled, access retained but inactive' }} · {{ unavailable.join('、') }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { locale } from '@/locales'
import { previewKeys, type AccessCatalog, type AccessRoute } from '@/types/access'

const props = defineProps<{ catalog: AccessCatalog; original?: string[]; bulk?: boolean }>()
const keys = defineModel<string[]>({ required: true })
const advanced = ref(false)
const zh = locale.startsWith('zh')
const routes = (owner: string) => props.catalog.Routes.filter(r => r.ServerKey === owner)
const serverOf = (r: AccessRoute) => props.catalog.Servers.find(s => s.Key === r.ServerKey)
const label = (r: AccessRoute) => {
  const name = r.Protocol === 'reality' ? 'Reality' : r.Protocol === 'hysteria2' ? 'Hysteria2' : r.Protocol
  return (r.LocalID ? r.Tag + ' · ' + name : name) + (!r.Enabled ? (zh ? '（停用）' : ' (disabled)') : '')
}
const items = computed(() => props.catalog.Routes.map(r => ({ value: r.Key, title: serverOf(r)?.Name + ' / ' + label(r) })))
const title = (key: string) => items.value.find(i => i.value === key)?.title ?? key
const unavailable = computed(() => props.catalog.Routes.filter(r => keys.value.includes(r.Key) && (!r.Enabled || !serverOf(r)?.Enabled)).map(r => title(r.Key)))
const preview = computed(() => {
  const diff = previewKeys(props.original ?? [], keys.value)
  return [
    { title: zh ? '新增' : 'Add', names: diff.added.map(title), color: 'text-success' },
    { title: zh ? '保留' : 'Keep', names: diff.kept.map(title), color: 'text-medium-emphasis' },
    { title: zh ? '撤销' : 'Revoke', names: diff.removed.map(title), color: 'text-error' },
  ].filter(p => p.names.length)
})
function toggle(key: string) {
  keys.value = keys.value.includes(key) ? keys.value.filter(k => k !== key) : [...keys.value, key]
}
</script>
