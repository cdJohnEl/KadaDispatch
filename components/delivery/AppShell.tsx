'use client';

import type { LucideIcon } from 'lucide-react';
import { LogOut } from 'lucide-react';
import { Logo, LogoMark } from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface ShellTab<T extends string> {
  id: T;
  label: string;
  icon: LucideIcon;
}

interface AppShellProps<T extends string> {
  /** What this person is here as, such as "Seller". */
  role: string;
  tabs: ShellTab<T>[];
  active: T;
  onSelect: (tab: T) => void;
  onSignOut: () => void;
  /** Extra control in the header, such as the driver's online switch. */
  control?: React.ReactNode;
  children: React.ReactNode;
}

/** Frame for the signed-in pages: tabs sit at the thumb on phones and at the side on larger screens. */
export function AppShell<T extends string>({
  role,
  tabs,
  active,
  onSelect,
  onSignOut,
  control,
  children,
}: AppShellProps<T>) {
  const select = (id: T) => {
    onSelect(id);
    window.scrollTo(0, 0);
  };

  return (
    <div className="min-h-[100dvh] bg-secondary">
      <header className="bg-background">
        <div aria-hidden="true" className="weave-strip" />
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo className="hidden sm:inline-flex" />
            <LogoMark className="h-7 sm:hidden" />
            <span className="border-l pl-3 font-semibold">{role}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            {control}
            <Button variant="ghost" className="px-3" onClick={onSignOut} aria-label="Sign out">
              <LogOut className="h-5 w-5 sm:mr-2" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:grid lg:grid-cols-[13rem_1fr] lg:gap-10 lg:pb-16 lg:pt-10">
        <nav
          aria-label={`${role} pages`}
          className="fixed inset-x-0 bottom-0 z-40 border-t bg-background pb-[env(safe-area-inset-bottom)] lg:static lg:border-0 lg:bg-transparent lg:pb-0"
        >
          <ul className="flex lg:sticky lg:top-6 lg:flex-col lg:gap-1">
            {tabs.map(({ id, label, icon: Icon }) => (
              <li key={id} className="flex-1">
                <button
                  type="button"
                  aria-current={id === active ? 'page' : undefined}
                  onClick={() => select(id)}
                  className={cn(
                    'flex h-16 w-full flex-col items-center justify-center gap-1 border-t-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring lg:h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-md lg:border-t-0 lg:px-4 lg:text-base',
                    id === active
                      ? 'border-primary text-primary lg:bg-primary lg:text-primary-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground lg:hover:bg-accent'
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}

export function PageTitle({ children }: { children: React.ReactNode }) {
  return <h1 className="display mb-5 text-2xl sm:mb-6 sm:text-3xl">{children}</h1>;
}

/** Stands in for a list with nothing in it, and says what to do next. */
export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg border-2 border-dashed border-input px-6 py-12 text-center">
      <p className="text-lg font-bold">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-sm text-muted-foreground">{children}</div>}
    </div>
  );
}
