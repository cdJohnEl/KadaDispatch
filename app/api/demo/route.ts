import { z } from 'zod';
import { demoToken } from '@/lib/server/demo';
import { HttpError, parse, respond } from '@/lib/server/http';

const schema = z.object({ role: z.enum(['seller', 'driver']) });

export const POST = (request: Request) =>
  respond(async () => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'true') throw new HttpError(404, 'Not found');
    return { token: await demoToken((await parse(request, schema)).role) };
  });
