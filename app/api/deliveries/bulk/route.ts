import { bulkSchema } from '@/lib/schemas';
import { createDeliveries } from '@/lib/server/deliveries';
import { parse, respond } from '@/lib/server/http';
import { requireUser } from '@/lib/server/session';

export const POST = (request: Request) =>
  respond(async () => {
    const seller = await requireUser(request, 'seller');
    return { ids: await createDeliveries(seller, (await parse(request, bulkSchema)).deliveries) };
  });
