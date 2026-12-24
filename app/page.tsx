import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { HandoverDemo } from '@/components/landing/HandoverDemo';
import { ParcelViews } from '@/components/landing/ParcelViews';
import { PriceCheck } from '@/components/landing/PriceCheck';
import { Button } from '@/components/ui/button';

const WRAP = 'mx-auto w-full max-w-6xl px-4 sm:px-6';

const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

const STEPS = [
  { who: 'You', what: 'Post the parcel', detail: 'Pickup, drop-off, and any cash to collect. One at a time, or many from a CSV file.' },
  { who: 'A driver', what: 'Accepts the job', detail: 'Only drivers an admin has approved can see the job board.' },
  { who: 'The driver', what: 'Picks it up', detail: 'Your customer’s tracking page now shows their code.' },
  { who: 'Your customer', what: 'Follows along', detail: 'They see each step and where the driver was last seen.' },
  { who: 'Your customer', what: 'Says the code', detail: 'The driver types it in, and the parcel is marked delivered.' },
  { who: 'You', what: 'Get your cash', detail: 'Money collected at the door stays on record until you confirm you have it.' },
];

const PROBLEMS = [
  { title: 'Nobody is home', detail: 'The driver says why and brings the parcel back. The job stays open until you confirm you have it.' },
  { title: 'The driver can’t make it', detail: 'Before pickup, they can give the job back. It returns to the board for someone else.' },
  { title: 'The cash hasn’t reached you', detail: 'It stays listed as owed to you, against that driver’s name, until you say it arrived.' },
  { title: 'You and the driver disagree', detail: 'Either of you can report a problem. An admin decides, and both of you see the decision.' },
];

export default function HomePage() {
  return (
    <>
      <header className="border-b">
        <div className={`${WRAP} flex h-16 items-center justify-between gap-2`}>
          <Link href="/" className="flex rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4">
            <Logo />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            <Button asChild variant="ghost" className="px-3 sm:px-5">
              <Link href="/auth/login">Sign in</Link>
            </Button>
            <Button asChild className="hidden sm:inline-flex">
              <Link href="/auth/signup">Create account</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main>
        <section className="weave py-8 sm:py-14 lg:py-20">
          <div className={`${WRAP} grid gap-8 sm:gap-6 lg:grid-cols-[1fr_24rem]`}>
            <div className="stick flex flex-col justify-between rounded-lg bg-background p-6 sm:p-10">
              <h1 className="display text-[clamp(2rem,8.7vw,4.5rem)]">
                Not delivered until your customer says the code
              </h1>
              <div className="mt-6 sm:mt-10">
                <p className="max-w-xl text-lg text-muted-foreground sm:text-xl">
                  KadaDispatch connects sellers in Nigeria with dispatch riders. Every parcel ends with a
                  6-digit code, and the driver has to ask your customer for it.
                </p>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <Button asChild size="lg">
                    <Link href="/auth/signup?role=seller">Send a parcel</Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link href="/auth/signup?role=driver">Deliver as a driver</Link>
                  </Button>
                </div>
              </div>
            </div>
            <div className="stick [animation-delay:140ms]">
              <HandoverDemo />
            </div>
          </div>
        </section>

        <section className={`${WRAP} py-16 sm:py-24`}>
          <h2 className="display max-w-3xl text-3xl sm:text-5xl">Everyone sees only what they need</h2>
          <p className="mb-10 mt-5 max-w-2xl text-lg text-muted-foreground">
            This is one parcel, a pair of shoes going from Yaba to Ikeja. Pick a person to see it the way they do.
          </p>
          <ParcelViews />
        </section>

        <section className="bg-secondary py-16 sm:py-24">
          <div className={WRAP}>
            <h2 className="display max-w-3xl text-3xl sm:text-5xl">From your shop to their door</h2>
            <ol className="mt-12 grid gap-x-8 sm:grid-cols-2 sm:gap-y-12 lg:grid-cols-3">
              {STEPS.map(({ who, what, detail }, index) => (
                <li key={what} className="group relative flex gap-4 pb-9 last:pb-0 sm:block sm:pb-0">
                  {/* The strap: vertical on phones, across the row on larger screens. */}
                  <span
                    aria-hidden="true"
                    className={`absolute bg-primary max-sm:left-[1.125rem] max-sm:top-0 max-sm:h-full max-sm:w-2 sm:-right-8 sm:left-0 sm:top-3.5 sm:h-2 sm:max-lg:group-even:right-0 lg:group-[:nth-child(3n)]:right-0 ${
                      index === STEPS.length - 1 ? 'max-sm:hidden' : ''
                    }`}
                  />
                  <span className="display relative flex h-11 w-11 shrink-0 items-center justify-center rounded bg-brand-red text-lg text-white sm:h-9 sm:w-9 sm:text-base">
                    {index + 1}
                  </span>
                  <div className="sm:mt-5">
                    <p className="text-sm text-muted-foreground">{who}</p>
                    <h3 className="text-xl font-bold">{what}</h3>
                    <p className="mt-1.5 max-w-sm text-muted-foreground">{detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-primary py-16 text-primary-foreground sm:py-24">
          <div className={WRAP}>
            <h2 className="display max-w-3xl text-3xl sm:text-5xl">Know the fee before you post</h2>
            <div className="mt-10 sm:mt-14">
              <PriceCheck />
            </div>
            <p className="mt-10 max-w-2xl">
              These are example prices. Sellers, drivers and customers pay each other directly.
              KadaDispatch keeps the record and never holds the money.
            </p>
          </div>
        </section>

        <section className={`${WRAP} grid gap-10 py-16 sm:py-24 lg:grid-cols-[1fr_1.4fr] lg:gap-16`}>
          <h2 className="display text-3xl sm:text-5xl">When a delivery goes wrong</h2>
          <dl className="divide-y border-y">
            {PROBLEMS.map(({ title, detail }) => (
              <div key={title} className="py-6">
                <dt className="text-xl font-bold">{title}</dt>
                <dd className="mt-2 max-w-xl text-muted-foreground">{detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="weave px-4 py-14 sm:py-24">
          <div className="mx-auto max-w-2xl rounded-lg bg-background p-6 sm:p-12">
            <h2 className="display text-3xl sm:text-5xl">
              {isDemo ? 'Walk through a delivery yourself' : 'Send your first parcel'}
            </h2>
            <p className="mt-5 text-lg text-muted-foreground">
              {isDemo
                ? 'Open the demo seller in one browser and the demo driver in another, then take a parcel all the way to the code.'
                : 'Create an account, add the pickup and drop-off, and share the tracking link with your customer.'}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {isDemo && (
                <Button asChild size="lg">
                  <Link href="/auth/login">Open the demo</Link>
                </Button>
              )}
              <Button asChild size="lg" variant={isDemo ? 'outline' : 'default'}>
                <Link href="/auth/signup">Create account</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className={`${WRAP} flex flex-col gap-6 py-10 sm:flex-row sm:items-start sm:justify-between`}>
        <Logo />
        <p className="max-w-md text-sm text-muted-foreground">
          A portfolio project by cdJohnEl. It is not a running delivery business and takes no payments.{' '}
          <a
            href="https://github.com/cdJohnEl/KadaDispatch"
            className="font-semibold text-primary underline underline-offset-4"
          >
            See the code on GitHub
          </a>
        </p>
      </footer>
    </>
  );
}
