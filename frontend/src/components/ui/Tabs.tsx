import React from 'react';
import * as RadixTabs from '@radix-ui/react-tabs';

export interface TabDef {
  value: string;
  label: string;
}

interface TabsProps {
  value: string;
  onValueChange: (val: string) => void;
  tabs: TabDef[];
  children?: React.ReactNode;
}

export function Tabs({ value, onValueChange, tabs, children }: TabsProps) {
  return (
    <RadixTabs.Root value={value} onValueChange={onValueChange}>
      <RadixTabs.List className="inline-flex flex-wrap gap-1 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] p-1">
        {tabs.map((tab) => (
          <RadixTabs.Trigger
            key={tab.value}
            value={tab.value}
            className="min-h-[40px] px-4 py-2 text-sm font-semibold rounded-[var(--radius-sm)] whitespace-nowrap shrink-0 transition-colors cursor-pointer text-[var(--color-text-muted)] data-[state=active]:bg-[var(--color-surface)] data-[state=active]:text-[var(--color-primary)] data-[state=active]:shadow-[var(--shadow-sm)]"
          >
            {tab.label}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
      {children}
    </RadixTabs.Root>
  );
}

export const TabContent = RadixTabs.Content;
