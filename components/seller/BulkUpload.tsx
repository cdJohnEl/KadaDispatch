'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { createBulkDeliveries } from '@/lib/api';
import { errorMessage, naira } from '@/lib/format';
import { quote } from '@/lib/pricing';
import { deliverySchema, MAX_BULK, type DeliveryInput } from '@/lib/schemas';
import { Upload, Download, FileText } from 'lucide-react';
import { toast } from 'sonner';
import Papa from 'papaparse';

export function BulkUpload() {
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<DeliveryInput[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const downloadTemplate = () => {
    const template = [
      {
        pickupAddress: '1 Example Street',
        pickupArea: 'Yaba',
        pickupState: 'Lagos',
        dropoffAddress: '2 Example Avenue',
        dropoffArea: 'Wuse',
        dropoffState: 'FCT Abuja',
        recipientName: 'Example Name',
        recipientPhone: '08000000000',
        itemName: 'Electronics Package',
        itemSize: 'medium',
        itemWeight: 2.5,
        fragile: true,
        feePaidBy: 'seller',
        goodsAmount: 0
      }
    ];

    const csv = Papa.unparse(template);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bulk_delivery_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      parseFile(selectedFile);
    }
  };

  const parseFile = (file: File) => {
    setPreview([]);
    setErrors([]);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: ({ data }) => {
        if (data.length === 0) return setErrors(['That file has no rows']);
        if (data.length > MAX_BULK) return setErrors([`Upload at most ${MAX_BULK} deliveries at a time`]);

        const rows = data.map((row) =>
          deliverySchema.safeParse({
            ...row,
            itemSize: row.itemSize?.trim().toLowerCase(),
            itemWeight: row.itemWeight?.trim() ? Number(row.itemWeight) : undefined,
            fragile: row.fragile?.trim().toLowerCase() === 'true',
            feePaidBy: row.feePaidBy?.trim().toLowerCase(),
            goodsAmount: Number(row.goodsAmount || 0)
          })
        );
        const problems = rows.flatMap((row, index) =>
          row.success ? [] : [`Row ${index + 1}: ${row.error.issues[0].message}`]
        );
        // All or nothing, so nobody has to work out which rows were created.
        if (problems.length) return setErrors(problems);
        setPreview(rows.flatMap((row) => (row.success ? [row.data] : [])));
      },
      error: (error) => {
        toast.error('Error parsing file: ' + error.message);
      }
    });
  };

  const handleUpload = async () => {
    setLoading(true);
    try {
      const { ids } = await createBulkDeliveries(preview);
      toast.success(`Successfully created ${ids.length} delivery requests!`);
      setPreview([]);
      if (inputRef.current) inputRef.current.value = '';
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const feeOf = (delivery: DeliveryInput) =>
    quote({
      fromState: delivery.pickupState,
      toState: delivery.dropoffState,
      weight: delivery.itemWeight,
      fragile: delivery.fragile,
      feePaidBy: delivery.feePaidBy,
      goodsAmount: delivery.goodsAmount
    }).fee;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Bulk Upload Deliveries
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <Alert>
          <FileText className="h-4 w-4" />
          <AlertDescription>
            Upload a CSV file with multiple delivery requests. Download the template to see the required format.
          </AlertDescription>
        </Alert>

        <div className="flex gap-4">
          <Button variant="outline" onClick={downloadTemplate}>
            <Download className="h-4 w-4 mr-2" />
            Download Template
          </Button>
        </div>

        <div className="space-y-2">
          <Label htmlFor="csv-file">Upload CSV File</Label>
          <Input
            id="csv-file"
            type="file"
            accept=".csv"
            ref={inputRef}
            onChange={handleFileChange}
          />
        </div>

        {errors.length > 0 && (
          <Alert variant="destructive">
            <AlertDescription>
              <p className="font-medium">Nothing was uploaded. Please fix these rows and try again:</p>
              <ul className="list-disc pl-5">
                {errors.slice(0, 10).map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
              {errors.length > 10 && <p>... and {errors.length - 10} more</p>}
            </AlertDescription>
          </Alert>
        )}

        {preview.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Preview ({preview.length} deliveries)</h3>
            <div className="max-h-60 overflow-y-auto border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-muted">
                  <tr>
                    <th className="p-2 text-left">Item</th>
                    <th className="p-2 text-left">From</th>
                    <th className="p-2 text-left">To</th>
                    <th className="p-2 text-left">Recipient</th>
                    <th className="p-2 text-left">Weight</th>
                    <th className="p-2 text-left">Fee</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.slice(0, 10).map((delivery, index) => (
                    <tr key={index} className="border-t">
                      <td className="p-2">{delivery.itemName}</td>
                      <td className="p-2">{delivery.pickupArea}, {delivery.pickupState}</td>
                      <td className="p-2">{delivery.dropoffArea}, {delivery.dropoffState}</td>
                      <td className="p-2">{delivery.recipientName}</td>
                      <td className="p-2">{delivery.itemWeight}kg</td>
                      <td className="p-2">{naira(feeOf(delivery))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.length > 10 && (
                <div className="p-2 text-center text-muted-foreground">
                  ... and {preview.length - 10} more
                </div>
              )}
            </div>

            <Button onClick={handleUpload} disabled={loading} className="w-full">
              {loading ? 'Creating Deliveries...' : `Create ${preview.length} Deliveries`}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}