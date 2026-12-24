'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { deliveryAction } from '@/lib/api';
import { errorMessage } from '@/lib/format';
import type { DeliveryAction } from '@/lib/schemas';

interface ActionButtonProps extends Omit<ButtonProps, 'onClick'> {
  deliveryId: string;
  /** Given what the person typed, or an empty string when `ask` is not set. */
  action: (text: string) => DeliveryAction;
  success: string;
  /** Asks for a written reason before sending. */
  ask?: string;
  /** Asks for a second click, for steps that cannot be undone. */
  confirm?: string;
}

export function ActionButton({ deliveryId, action, success, ask, confirm, children, ...props }: ActionButtonProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');

  const send = async () => {
    setBusy(true);
    try {
      await deliveryAction(deliveryId, action(text.trim()));
      toast.success(success);
      setOpen(false);
      setText('');
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  if (open) {
    return (
      <div className="w-full space-y-2 rounded-md bg-secondary p-4">
        <p className="font-semibold">{ask ?? confirm}</p>
        {ask && <Textarea aria-label={ask} value={text} maxLength={500} onChange={(e) => setText(e.target.value)} />}
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setOpen(false)}>
            Go back
          </Button>
          <Button size="sm" disabled={busy || (Boolean(ask) && !text.trim())} onClick={send}>
            {busy ? 'Sending...' : children}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Button {...props} disabled={busy} onClick={() => (ask || confirm ? setOpen(true) : send())}>
      {busy ? 'Sending...' : children}
    </Button>
  );
}
