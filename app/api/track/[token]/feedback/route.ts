import { feedbackSchema } from '@/lib/schemas';
import { parse, respond } from '@/lib/server/http';
import { addFeedback } from '@/lib/server/tracking';

export const POST = (request: Request, { params }: { params: Promise<{ token: string }> }) =>
  respond(async () => addFeedback((await params).token, await parse(request, feedbackSchema)));
