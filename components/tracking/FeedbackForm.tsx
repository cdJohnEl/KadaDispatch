'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { sendFeedback } from '@/lib/api';
import { errorMessage } from '@/lib/format';
import { Star } from 'lucide-react';
import { toast } from 'sonner';

interface FeedbackFormProps {
  token: string;
}

export function FeedbackForm({ token }: FeedbackFormProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }

    setLoading(true);
    try {
      await sendFeedback(token, { rating, comment });
      
      setSubmitted(true);
      toast.success('Feedback sent');
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <Card>
        <CardContent className="!p-6 text-center">
          <div className="mb-2 text-success">
            <Star className="h-8 w-8 mx-auto fill-current" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Thank you</h3>
          <p className="text-muted-foreground">The seller can see your rating.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>How did the delivery go?</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-2">Rating</label>
            <div className="-ml-2 flex">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  aria-label={`${star} out of 5`}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`rounded p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    star <= rating ? 'text-cash' : 'text-border'
                  }`}
                >
                  <Star className="h-8 w-8 fill-current" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="comment" className="block text-sm font-semibold mb-2">
              Anything to add? (optional)
            </label>
            <Textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
            />
          </div>

          <Button type="submit" disabled={loading || rating === 0} className="w-full">
            {loading ? 'Sending...' : 'Send feedback'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
