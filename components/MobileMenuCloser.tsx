'use client'

import { useEffect } from 'react'

/**
 * The mobile menu is opened by a CSS-only checkbox toggle (#rd-nav-toggle),
 * so nothing closes it when a menu link is tapped. On pages where the link
 * only changes the anchor, the menu would stay open over the content.
 * This closes the menu on any tap inside it and lets the link navigate.
 */
export default function MobileMenuCloser() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (target && target.closest('.mobilemenu a')) {
        const t = document.getElementById(
          'rd-nav-toggle',
        ) as HTMLInputElement | null
        if (t) t.checked = false
      }
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
  return null
}
