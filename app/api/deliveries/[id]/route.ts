import { actionSchema } from '@/lib/schemas';
import { runAction } from '@/lib/server/deliveries';
import { parse, respond } from '@/lib/server/http';
import { requireUser } from '@/lib/server/session';

export const POST = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  respond(async () => {
    const user = await requireUser(request);
    await runAction((await params).id, user, await parse(request, actionSchema));
  });
