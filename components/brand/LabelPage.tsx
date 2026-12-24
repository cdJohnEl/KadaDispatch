import Link from 'next/link';
import { Logo } from './Logo';

/** A single message on a label stuck to the bag. Used when there is nothing else on the page. */
export function LabelPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="weave flex min-h-[100dvh] items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-lg bg-background p-6 sm:p-10">
        <Link href="/" className="inline-block">
          <Logo />
        </Link>
        <h1 className="display mt-8 text-3xl sm:text-4xl">{title}</h1>
        <div className="mt-4 space-y-6 text-muted-foreground">{children}</div>
      </div>
    </main>
  );
}
