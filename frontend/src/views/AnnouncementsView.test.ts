import { createPinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { announcementsApi, type Announcement } from '@/api/announcements'
import { leasesApi } from '@/api/leases'
import { useAuthStore, type Role } from '@/stores/auth'
import { useBadgesStore } from '@/stores/badges'
import AnnouncementsView from './AnnouncementsView.vue'

const unread: Announcement = {
  id: 2,
  title: 'Zapora vode',
  body: 'Voda bo zaprta v četrtek.',
  floor: null,
  target_label: 'Cela stavba',
  published_at: '2026-07-02T09:00:00Z',
  author: 'Lastnik',
  read_at: null,
}
const read: Announcement = {
  ...unread,
  id: 1,
  title: 'Dela v pritličju',
  body: 'Vhod je začasno zaprt.',
  published_at: '2026-07-01T09:00:00Z',
  read_at: '2026-07-01T10:00:00Z',
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((settle) => { resolve = settle })
  return { promise, resolve }
}

async function mountAnnouncements(role: Role = 'tenant', path = '/obvestila') {
  const pinia = createPinia()
  useAuthStore(pinia).user = {
    id: 1,
    name: 'Uporabnik',
    email: 'user@example.test',
    phone: null,
    memberships: [{
      role,
      role_label: role === 'tenant' ? 'Najemnik' : 'Lastnik',
      building: { id: 9, name: 'Lipa', address: 'Lipova 1', apartments_count: 12 },
    }],
  }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/obvestila/:id?', component: AnnouncementsView }],
  })
  await router.push(path)
  const wrapper = mount(AnnouncementsView, { attachTo: document.body, global: { plugins: [pinia, router] } })
  onTestFinished(() => wrapper.unmount())
  await flushPromises()
  return {
    wrapper,
    badges: useBadgesStore(pinia),
    titles: () => wrapper.findAll('article h2').map((heading) => heading.text()),
    filter: () => wrapper.get<HTMLInputElement>('input[type="checkbox"]'),
  }
}

describe('Neprebrana obvestila', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(announcementsApi, 'list').mockResolvedValue([unread, read])
  })

  it('najemniku privzeto pokaže vsa obvestila in omogoči preklop', async () => {
    const { titles, filter } = await mountAnnouncements()
    expect(titles()).toEqual([unread.title, read.title])
    expect(filter().element.checked).toBe(false)

    await filter().setValue(true)
    expect(titles()).toEqual([unread.title])

    await filter().setValue(false)
    expect(titles()).toEqual([unread.title, read.title])
    expect(announcementsApi.list).toHaveBeenCalledTimes(1)
  })

  it('po odgovoru API skrije potrjeno obvestilo, posodobi oznako in vrne fokus', async () => {
    const confirmation = deferred<Announcement>()
    const confirmRead = vi.spyOn(announcementsApi, 'confirmRead').mockReturnValue(confirmation.promise)
    const { wrapper, badges, titles, filter } = await mountAnnouncements()
    badges.set('/obvestila', 1)
    await filter().setValue(true)

    const button = wrapper.get<HTMLButtonElement>('article button.btn-primary')
    button.element.focus()
    await button.trigger('click')
    expect(confirmRead).toHaveBeenCalledWith(unread.id)
    expect(titles()).toEqual([unread.title])
    expect(badges.counts['/obvestila']).toBe(1)

    confirmation.resolve({ ...unread, read_at: '2026-07-02T10:00:00Z' })
    await flushPromises()
    expect(titles()).toEqual([])
    expect(wrapper.get('[role="status"]').text()).toBe('Ni neprebranih obvestil.')
    expect(badges.counts['/obvestila']).toBe(0)
    expect(document.activeElement).toBe(filter().element)

    await filter().setValue(false)
    expect(titles()).toEqual([unread.title, read.title])
    expect(wrapper.findAll('article')[0].text()).toContain('Branje ste potrdili')
  })

  it('med nalaganjem in v stavbi brez objav prikaže ustrezni sporočili', async () => {
    const list = deferred<Announcement[]>()
    vi.mocked(announcementsApi.list).mockReturnValue(list.promise)
    const { wrapper, filter } = await mountAnnouncements()
    expect(wrapper.text()).toContain('Nalagam …')
    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(false)

    list.resolve([])
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toBe('Ni objavljenih obvestil.')
    await filter().setValue(true)
    expect(wrapper.get('[role="status"]').text()).toBe('Ni neprebranih obvestil.')
  })

  it('lastniku prikaže obveščenost brez filtra', async () => {
    vi.mocked(announcementsApi.list).mockResolvedValue([{ ...unread, informed: { informed: 1, total: 2 } }])
    vi.spyOn(leasesApi, 'apartments').mockResolvedValue([])
    const { wrapper } = await mountAnnouncements('landlord')
    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(false)
    expect(wrapper.get('article').text()).toContain('1 od 2 stanovanj')
  })

  it('odpre prebrano obvestilo iz neposredne povezave', async () => {
    const { wrapper, filter } = await mountAnnouncements('tenant', '/obvestila/1')
    expect(filter().element.checked).toBe(false)
    expect(wrapper.get('article:last-of-type').text()).toContain('Objavil Lastnik')
  })
})

describe('Iskanje obvestil', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(announcementsApi, 'list').mockResolvedValue([unread, read])
  })

  it('najemniku združi iskanje s filtrom neprebranih', async () => {
    const { wrapper, filter, titles } = await mountAnnouncements()
    const search = wrapper.get('input[type="search"]')
    await search.setValue('  PRITLIČJU  ')
    expect(titles()).toEqual([read.title])

    await filter().setValue(true)
    expect(wrapper.get('[role="status"]').text()).toBe('Ni obvestil, ki ustrezajo iskanju.')

    await search.setValue(' ')
    expect(titles()).toEqual([unread.title])
    await filter().setValue(false)
    expect(titles()).toEqual([unread.title, read.title])
    expect(announcementsApi.list).toHaveBeenCalledTimes(1)
  })

  it('lastniku najde obvestilo po vsebini', async () => {
    vi.spyOn(leasesApi, 'apartments').mockResolvedValue([])
    const { wrapper, titles } = await mountAnnouncements('landlord')
    await wrapper.get('input[type="search"]').setValue('ZAČASNO')
    expect(titles()).toEqual([read.title])
  })
})
