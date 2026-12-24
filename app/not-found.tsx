import Link from 'next/link';
import { LabelPage } from '@/components/brand/LabelPage';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <LabelPage title="There is no page at this address">
      <p>If you were sent a tracking link, open it again from the original message. Part of it may be missing.</p>
      <Button asChild>
        <Link href="/">Go to the home page</Link>
      </Button>
    </LabelPage>
  );
}
