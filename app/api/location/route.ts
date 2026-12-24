import { locationSchema } from '@/lib/schemas';
import { saveLocation } from '@/lib/server/deliveries';
import { parse, respond } from '@/lib/server/http';
import { requireUser } from '@/lib/server/session';

export const POST = (request: Request) =>
  respond(async () => {
    const driver = await requireUser(request, 'driver');
    return { updated: await saveLocation(driver, await parse(request, locationSchema)) };
  });
