import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { TlButton, TlIcon, TlIconButton, TlMenuItem, TlMenuPanel, TlSearchField, TlTooltip, TL_ICONS } from '@lib/components/ui'

describe('TlButton', () => {
  it('defaults to a primary, non-submitting button', () => {
    const w = mount(TlButton, { slots: { default: 'Explore period' } })
    const b = w.get('button')
    expect(b.text()).toBe('Explore period')
    expect(b.attributes('type')).toBe('button')
    expect(b.attributes('data-variant')).toBe('primary')
    expect(b.classes().join(' ')).toContain('--tl-color-surface-accent')
  })

  it('renders the secondary style and native disabled', () => {
    const w = mount(TlButton, { props: { variant: 'secondary', disabled: true } })
    const b = w.get('button')
    expect(b.attributes('data-variant')).toBe('secondary')
    expect(b.classes().join(' ')).toContain('--tl-color-surface-card')
    expect(b.element.disabled).toBe(true)
  })
})

describe('TlSearchField', () => {
  it('uses the placeholder as its accessible name and supports v-model', async () => {
    const w = mount(TlSearchField, {
      props: { modelValue: '', 'onUpdate:modelValue': (v: string) => w.setProps({ modelValue: v }) },
    })
    const input = w.get('input')
    expect(input.attributes('type')).toBe('search')
    expect(input.attributes('aria-label')).toBe('Search people and events…')
    await input.setValue('Moses')
    expect(w.props('modelValue')).toBe('Moses')
  })

  it('prefers an explicit label over the placeholder', () => {
    const w = mount(TlSearchField, { props: { label: 'Search', placeholder: 'ძიება…' } })
    expect(w.get('input').attributes('aria-label')).toBe('Search')
  })
})

describe('TlIcon', () => {
  it('maps every design icon to a component', () => {
    expect(Object.keys(TL_ICONS)).toHaveLength(15)
    for (const c of Object.values(TL_ICONS)) expect(c).toBeTruthy()
  })

  it('is decorative unless labelled, and uses the design stroke width', () => {
    const plain = mount(TlIcon, { props: { name: 'people' } }).get('svg')
    expect(plain.attributes('aria-hidden')).toBe('true')
    expect(plain.attributes('stroke-width')).toBe('1.8')
    expect(plain.attributes('width')).toBe('24')

    const named = mount(TlIcon, { props: { name: 'places', label: 'Places', size: 20 } }).get('svg')
    expect(named.attributes('aria-hidden')).toBeUndefined()
    expect(named.attributes('aria-label')).toBe('Places')
    expect(named.attributes('role')).toBe('img')
  })
})

describe('TlIconButton', () => {
  it('names the button and shows the same label in a hidden tooltip', () => {
    const w = mount(TlIconButton, { props: { icon: 'people', label: 'People' } })
    const b = w.get('button')
    expect(b.attributes('aria-label')).toBe('People')
    expect(b.get('svg').attributes('width')).toBe('20')
    const tip = w.getComponent(TlTooltip)
    expect(tip.text()).toBe('People')
    expect(tip.attributes('aria-hidden')).toBe('true')
  })

  it('reflects a toggle state through aria-pressed', () => {
    const w = mount(TlIconButton, { props: { icon: 'saved', label: 'Saved items', pressed: true } })
    expect(w.get('button').attributes('aria-pressed')).toBe('true')
  })
})

describe('TlMenuPanel', () => {
  it('renders an optional heading above the slotted items', () => {
    const w = mount(TlMenuPanel, { props: { heading: '3 Results' }, slots: { default: '<button>Adam</button>' } })
    expect(w.get('p').text()).toBe('3 Results')
    expect(w.get('button').text()).toBe('Adam')
    expect(mount(TlMenuPanel).find('p').exists()).toBe(false)
  })
})

describe('TlMenuItem', () => {
  it('shows title, meta and a period accent stripe', () => {
    const w = mount(TlMenuItem, { props: { title: 'Adam', meta: '4004 BC', accent: '#bb3380' } })
    const b = w.get('button')
    expect(b.attributes('type')).toBe('button')
    expect(b.text()).toContain('Adam')
    expect(b.text()).toContain('4004 BC')
    expect(w.get('[aria-hidden="true"]').attributes('style')).toContain('background-color')
  })

  it('marks the active row and passes listeners to the button', async () => {
    let clicks = 0
    const w = mount(TlMenuItem, { props: { title: 'Noah', active: true }, attrs: { onClick: () => { clicks++ } } })
    const b = w.get('button')
    expect(b.attributes('data-active')).toBe('true')
    expect(b.classes().join(' ')).toContain('--tl-color-surface-selected')
    expect(w.find('[aria-hidden="true"]').exists()).toBe(false)
    await b.trigger('click')
    expect(clicks).toBe(1)
  })
})
