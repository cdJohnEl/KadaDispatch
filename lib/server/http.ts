import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError, type z } from 'zod';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

/** Runs a route and turns errors into JSON. Unexpected ones are logged, not shown. */
export async function respond(run: () => Promise<unknown>) {
  try {
    return NextResponse.json((await run()) ?? { ok: true });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof ZodError) {
      const { message, path } = error.issues[0];
      const row = path[0] === 'deliveries' && typeof path[1] === 'number' ? `Row ${path[1] + 1}: ` : '';
      return NextResponse.json({ error: row + message }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}

export async function parse<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The request is not valid JSON');
  });
  return schema.parse(body);
}
