'use client';

import { useState } from 'react';
import { CreditCard, MapPin, Package, User } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { createDelivery } from '@/lib/api';
import { errorMessage, naira } from '@/lib/format';
import { quote, STATES, ZONE_LABELS } from '@/lib/pricing';
import { deliverySchema } from '@/lib/schemas';
import type { FeePayer, ItemSize } from '@/lib/types';

const EMPTY = {
  pickupAddress: '',
  pickupArea: '',
  pickupState: 'Lagos',
  dropoffAddress: '',
  dropoffArea: '',
  dropoffState: 'Lagos',
  recipientName: '',
  recipientPhone: '',
  itemName: '',
  itemSize: 'small' as ItemSize,
  itemWeight: '1',
  fragile: false,
  feePaidBy: 'seller' as FeePayer,
  goodsAmount: '',
};

export function CreateDeliveryForm() {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const set = (changes: Partial<typeof EMPTY>) => setForm((prev) => ({ ...prev, ...changes }));

  const price = quote({
    fromState: form.pickupState,
    toState: form.dropoffState,
    weight: Number(form.itemWeight) || 0,
    fragile: form.fragile,
    feePaidBy: form.feePaidBy,
    goodsAmount: Number(form.goodsAmount) || 0,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = deliverySchema.safeParse({
      ...form,
      itemWeight: Number(form.itemWeight),
      goodsAmount: Number(form.goodsAmount || 0),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }

    setLoading(true);
    try {
      await createDelivery(parsed.data);
      toast.success('Delivery request created. Drivers can now see it.');
      setForm(EMPTY);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const place = (kind: 'pickup' | 'dropoff', label: string) => (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{label}</legend>
      <Textarea
        aria-label={`${label} street address`}
        placeholder="Street address and landmark"
        value={form[`${kind}Address`]}
        onChange={(e) => set({ [`${kind}Address`]: e.target.value })}
        required
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          aria-label={`${label} area`}
          placeholder="Area or town, e.g. Yaba"
          value={form[`${kind}Area`]}
          onChange={(e) => set({ [`${kind}Area`]: e.target.value })}
          required
        />
        <NativeSelect
          aria-label={`${label} state`}
          value={form[`${kind}State`]}
          onChange={(e) => set({ [`${kind}State`]: e.target.value })}
        >
          {STATES.map((state) => (
            <option key={state}>{state}</option>
          ))}
        </NativeSelect>
      </div>
    </fieldset>
  );

  const line = (label: string, amount: number) => (
    <div className="flex justify-between text-muted-foreground">
      <span>{label}</span>
      <span>{naira(amount)}</span>
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Package className="h-5 w-5" />
          Create New Delivery
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              <MapPin className="h-4 w-4" />
              Addresses
            </h3>
            {place('pickup', 'Pickup')}
            {place('dropoff', 'Drop-off')}
            <p className="text-xs text-muted-foreground">
              Drivers only see the area and state until they accept.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              <User className="h-4 w-4" />
              Recipient
            </h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="recipient-name">Name</Label>
                <Input
                  id="recipient-name"
                  value={form.recipientName}
                  onChange={(e) => set({ recipientName: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="recipient-phone">Phone number</Label>
                <Input
                  id="recipient-phone"
                  type="tel"
                  value={form.recipientPhone}
                  onChange={(e) => set({ recipientPhone: e.target.value })}
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              <Package className="h-4 w-4" />
              Item Details
            </h3>
            <div className="space-y-2">
              <Label htmlFor="item-name">Item Name/Description</Label>
              <Input
                id="item-name"
                value={form.itemName}
                onChange={(e) => set({ itemName: e.target.value })}
                placeholder="What are you sending?"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="size">Size</Label>
                <NativeSelect
                  id="size"
                  value={form.itemSize}
                  onChange={(e) => set({ itemSize: e.target.value as ItemSize })}
                >
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                </NativeSelect>
              </div>
              <div className="space-y-2">
                <Label htmlFor="weight">Weight (kg)</Label>
                <Input
                  id="weight"
                  type="number"
                  min="0.1"
                  max="1000"
                  step="0.1"
                  value={form.itemWeight}
                  onChange={(e) => set({ itemWeight: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch id="fragile" checked={form.fragile} onCheckedChange={(fragile) => set({ fragile })} />
              <Label htmlFor="fragile">Fragile Item</Label>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              <CreditCard className="h-4 w-4" />
              Money
            </h3>
            <div className="space-y-2">
              <Label htmlFor="goods">Price of goods to collect at the door (₦)</Label>
              <Input
                id="goods"
                type="number"
                min="0"
                step="1"
                placeholder="0 if your customer has already paid you"
                value={form.goodsAmount}
                onChange={(e) => set({ goodsAmount: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Who pays the driver the delivery fee?</Label>
              <RadioGroup
                value={form.feePaidBy}
                onValueChange={(value) => set({ feePaidBy: value as FeePayer })}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="seller" id="fee-seller" />
                  <Label htmlFor="fee-seller">I pay the driver at pickup</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="recipient" id="fee-recipient" />
                  <Label htmlFor="fee-recipient">The recipient pays at the door</Label>
                </div>
              </RadioGroup>
              <p className="text-xs text-muted-foreground">
                KadaDispatch does not take payments. It only records what was agreed and collected.
              </p>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-blue-50 p-4 rounded-lg border border-green-200">
              <div className="flex justify-between items-center mb-3">
                <span className="font-semibold">Delivery fee</span>
                <span className="text-2xl font-bold text-green-600">{naira(price.fee)}</span>
              </div>
              <div className="space-y-1 text-sm border-t border-green-200 pt-2">
                {line(ZONE_LABELS[price.zone], price.base)}
                {line('Weight', price.weight)}
                {form.fragile && line('Fragile handling', price.fragile)}
                {price.cashHandling > 0 && line('Cash handling (2%)', price.cashHandling)}
                <div className="flex justify-between font-medium pt-1">
                  <span>Recipient pays at the door</span>
                  <span>{naira(price.amountDue)}</span>
                </div>
              </div>
            </div>
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? 'Creating Request...' : 'Create Delivery Request'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
