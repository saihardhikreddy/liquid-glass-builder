// Liquid Glass UI, as one browser module for pages that do not run React themselves.
// The components and engine are Liquid Glass UI's own (MIT, (c) 2026 Bilal Abdullah Gürşen,
// https://github.com/bilalgursen/liquid-glass), unmodified; React 19 (MIT, Meta) is bundled.
// This file only adds mount()/h() so any stack can place them.
import * as React from 'react'
import { createRoot } from 'react-dom/client'

export * from './src-lg/index'
export * from './src-lg/glass-accordion'
export * from './src-lg/glass-carousel'
export * from './src-lg/glass-date-reel'
export * from './src-lg/glass-dialog'
export * from './src-lg/glass-dropdown-menu'
export * from './src-lg/glass-input'
export * from './src-lg/glass-menu'
export * from './src-lg/glass-popover'
export * from './src-lg/glass-search'
export * from './src-lg/glass-select'
export * from './src-lg/glass-toast'
export { SWEEP, sweepPage, sweepFrom, warmSweep, pullPage } from './src-lg/glass-sweep'
export { RangeSlider } from './src-lg/controls/RangeSlider'
export { Switch } from './src-lg/controls/Switch'
export { Checkbox } from './src-lg/controls/Checkbox'
export { Icon } from './src-lg/controls/Icon'
export { React, createRoot }

/** React.createElement, for writing trees without JSX: h(GlassButton, { size: 'lg' }, 'Continue'). */
export const h = React.createElement

/**
 * Renders a component (or any element tree) into a DOM element and returns a handle.
 *   const btn = mount('#cta', GlassButton, { material: 'tinted', size: 'lg', style: {...} }, 'Continue')
 *   btn.update({ disabled: true }); btn.unmount()
 */
export function mount(target: Element | string, type: any, props: Record<string, any> = {}, ...children: any[]) {
  const el = typeof target === 'string' ? document.querySelector(target) : target
  if (!el) throw new Error(`[liquid-glass-ui] mount: no element for ${String(target)}`)
  el.classList.add("lgui")
  const root = createRoot(el)
  let current = { ...props }
  let kids = children
  const render = () => root.render(React.isValidElement(type) ? type : React.createElement(type, current, ...kids))
  render()
  return {
    root,
    update(next: Record<string, any> = {}, ...nextChildren: any[]) {
      current = { ...current, ...next }
      if (nextChildren.length) kids = nextChildren
      render()
    },
    unmount() { root.unmount() },
  }
}
