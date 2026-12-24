import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';

interface AuthLayoutProps {
  title: string;
  switchText: string;
  switchLabel: string;
  switchHref: string;
  children: React.ReactNode;
}

export function AuthLayout({ title, switchText, switchLabel, switchHref, children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-[100dvh] grid-rows-[auto_1fr] lg:grid-cols-[1fr_1.1fr] lg:grid-rows-1">
      <div className="weave flex h-20 items-center p-4 sm:px-6 lg:h-auto lg:items-start lg:p-12">
        <Link
          href="/"
          className="rounded-md bg-background px-4 py-3 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-cash"
        >
          <Logo />
        </Link>
      </div>
      <main className="flex justify-center px-4 py-10 sm:px-6 lg:items-center lg:py-16">
        <div className="w-full max-w-md">
          <h1 className="display text-3xl sm:text-4xl">{title}</h1>
          <p className="mt-3 text-muted-foreground">
            {switchText}{' '}
            <Link href={switchHref} className="font-semibold text-primary underline underline-offset-4">
              {switchLabel}
            </Link>
          </p>
          <div className="mt-8 space-y-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
