'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';
import SignatureCanvas from 'react-signature-canvas';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { deliveryAction } from '@/lib/api';
import { errorMessage, naira } from '@/lib/format';
import { compressPhoto } from '@/lib/image';
import type { Delivery } from '@/lib/types';

export function CompleteDelivery({ delivery, onClose }: { delivery: Delivery; onClose: () => void }) {
  const [code, setCode] = useState('');
  const [cashConfirmed, setCashConfirmed] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signature = useRef<SignatureCanvas>(null);
  const { amountDue } = delivery.cash;

  const choosePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return setPhoto(null);
    setBusy(true);
    try {
      setPhoto(await compressPhoto(file));
    } catch (error) {
      setPhoto(null);
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const signed = signature.current && !signature.current.isEmpty();
      await deliveryAction(delivery.id, {
        action: 'complete',
        code,
        cashConfirmed,
        ...(photo
          ? { proof: { type: 'photo', dataUrl: photo } }
          : signed && {
              proof: { type: 'signature', dataUrl: signature.current!.toDataURL('image/png') },
            }),
      });
      toast.success('Delivery completed');
      onClose();
    } catch (error) {
      toast.error(errorMessage(error));
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Finish: {delivery.itemDetails.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-5">
          {amountDue > 0 && (
            <label className="flex items-start gap-3 cursor-pointer rounded-md bg-cash-soft p-4 font-semibold">
              <input
                type="checkbox"
                className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
                checked={cashConfirmed}
                onChange={(e) => setCashConfirmed(e.target.checked)}
                required
              />
              <span>I have collected {naira(amountDue)} from the recipient.</span>
            </label>
          )}

          <div className="space-y-2">
            <Label htmlFor="code">Delivery code</Label>
            <Input
              id="code"
              inputMode="numeric"
              autoComplete="off"
              pattern="\d{6}"
              maxLength={6}
              placeholder="6 digits"
              className="display h-16 text-center text-3xl tracking-[0.2em] placeholder:text-lg placeholder:font-normal placeholder:tracking-normal"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              required
            />
            <p className="text-xs text-muted-foreground">
              Ask {delivery.recipientName} for the code on their tracking page.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="photo">Photo of the delivered parcel (optional)</Label>
            <Input id="photo" type="file" accept="image/*" capture="environment" onChange={choosePhoto} />
          </div>

          {!photo && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Or a signature (optional)</Label>
                <Button type="button" size="sm" variant="ghost" onClick={() => signature.current?.clear()}>
                  Clear
                </Button>
              </div>
              <SignatureCanvas
                ref={signature}
                canvasProps={{ className: 'h-40 w-full rounded-md border border-input bg-background' }}
              />
            </div>
          )}

          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Go back
            </Button>
            <Button type="submit" className="flex-1" disabled={busy}>
              {busy ? 'Please wait...' : 'Complete delivery'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
