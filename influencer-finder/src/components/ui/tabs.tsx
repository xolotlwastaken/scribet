'use client'

import { useState, ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface TabsProps {
  value: string
  onValueChange: (value: string) => void
  children: ReactNode
  className?: string
}

interface TabsListProps {
  children: ReactNode
  className?: string
}

interface TabsTriggerProps {
  value: string
  children: ReactNode
  className?: string
}

interface TabsContentProps {
  value: string
  children: ReactNode
  className?: string
}

export function Tabs({ value, onValueChange, children, className }: TabsProps) {
  return (
    <div className={cn('w-full', className)} data-value={value} data-onvaluechange={onValueChange}>
      {children}
    </div>
  )
}

export function TabsList({ children, className }: TabsListProps) {
  return (
    <div className={cn(
      'inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground grid w-full',
      className
    )}>
      {children}
    </div>
  )
}

export function TabsTrigger({ value, children, className }: TabsTriggerProps) {
  const [activeValue, setActiveValue] = useState('')
  
  // Get the active value from the parent Tabs component
  const tabsElement = typeof window !== 'undefined' ? document.querySelector(`[data-value="${value}"]`)?.closest('[data-value]') : null
  const parentValue = tabsElement?.getAttribute('data-value') || ''
  const onValueChange = tabsElement?.getAttribute('data-onvaluechange')
  
  const isActive = parentValue === value

  const handleClick = () => {
    // Find parent Tabs component and trigger onChange
    const tabsContainer = typeof window !== 'undefined' ? 
      document.querySelector(`[data-value]`) : null
    if (tabsContainer) {
      // Trigger custom event that parent can listen to
      const event = new CustomEvent('tab-change', { detail: { value } })
      tabsContainer.dispatchEvent(event)
    }
  }

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
        isActive ? 'bg-background text-foreground shadow-sm' : 'hover:bg-background/50',
        className
      )}
      onClick={handleClick}
      type="button"
    >
      {children}
    </button>
  )
}

export function TabsContent({ value, children, className }: TabsContentProps) {
  const [activeValue, setActiveValue] = useState('')
  
  // Get the active value from the parent Tabs component
  const tabsElement = typeof window !== 'undefined' ? document.querySelector(`[data-value="${value}"]`)?.closest('[data-value]') : null
  const parentValue = tabsElement?.getAttribute('data-value') || ''
  
  const isActive = parentValue === value

  if (!isActive) return null

  return (
    <div className={cn('mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2', className)}>
      {children}
    </div>
  )
}
