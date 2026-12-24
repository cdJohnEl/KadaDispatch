import { respond } from '@/lib/server/http';
import { getTracking } from '@/lib/server/tracking';

export const GET = (_request: Request, { params }: { params: Promise<{ token: string }> }) =>
  respond(async () => getTracking((await params).token));
