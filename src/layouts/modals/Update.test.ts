import { flushPromises, mount } from '@vue/test-utils'
import { h, type FunctionalComponent } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { UpdateInfo } from '@/store/modules/data'
import Update from './Update.vue'

const { post, checkUpdate, store } = vi.hoisted(() => ({
  post: vi.fn(),
  checkUpdate: vi.fn(),
  store: { update: {} as UpdateInfo },
}))

vi.mock('@/store/modules/data', () => ({ default: () => ({ ...store, checkUpdate }) }))
vi.mock('@/plugins/httputil', () => ({ default: { post } }))
vi.mock('@/plugins/api', () => ({ default: { get: vi.fn() } }))

const content: FunctionalComponent = (_, { slots }) => h('div', slots.default?.())
const button: FunctionalComponent = (_, { slots }) => h('button', slots.default?.())
const alert: FunctionalComponent<{ text: string }> = ({ text }) => h('p', text)

const customURL = 'https://github.com/alex-huang-real/s-ui/releases/tag/v1.6.8-subtoken.2'

function openDialog(info: Partial<UpdateInfo>) {
  store.update = { current: '1.6.8-subtoken.1', latest: '', url: '', status: 'noRelease', method: 'systemd', hasUpdate: false, ...info }
  return mount(Update, {
    props: { modelValue: true },
    global: {
      components: {
        'v-dialog': content, 'v-card': content, 'v-card-title': content, 'v-row': content,
        'v-col': content, 'v-spacer': content, 'v-icon': content, 'v-divider': content,
        'v-card-text': content, 'v-chip': content, 'v-alert': alert,
        'v-card-actions': content, 'v-btn': button,
      },
      mocks: { $t: (key: string) => key, $vuetify: { locale: { isRtl: false } } },
    },
  })
}

describe('custom update dialog', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it.each(['noRelease', 'checkFailed', 'current'] as const)('explains %s and offers no installation', status => {
    const dialog = openDialog({ status })
    expect(dialog.text()).toContain(`update.${status}`)
    expect(dialog.find('button').exists()).toBe(false)
    expect(dialog.find('a').exists()).toBe(false)
    dialog.unmount()
  })

  it('links to the fork release and posts the upgrade for systemd', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true))
    post.mockResolvedValue({ success: false })
    const dialog = openDialog({ status: 'available', latest: '1.6.8-subtoken.2', url: customURL, hasUpdate: true })
    expect(dialog.get('a').attributes('href')).toBe(customURL)
    await dialog.get('button').trigger('click')
    await flushPromises()
    expect(post).toHaveBeenCalledWith('api/update', null)
    expect(checkUpdate).toHaveBeenCalledOnce()
    dialog.unmount()
  })

  it('offers the fork release for Docker without an image pull command', () => {
    const dialog = openDialog({ status: 'available', method: 'docker', url: customURL, hasUpdate: true })
    expect(dialog.text()).toContain('update.dockerHint')
    expect(dialog.get('a').attributes('href')).toBe(customURL)
    expect(dialog.find('button').exists()).toBe(false)
    expect(dialog.text()).not.toContain('docker compose pull')
    dialog.unmount()
  })

  it('does not offer an official release from an older backend', () => {
    const dialog = openDialog({ status: undefined, hasUpdate: true, url: 'https://github.com/alireza0/s-ui/releases/tag/v1.6.8' })
    expect(dialog.text()).toContain('update.checkFailed')
    expect(dialog.find('a').exists()).toBe(false)
    expect(dialog.find('button').exists()).toBe(false)
    dialog.unmount()
  })
})
