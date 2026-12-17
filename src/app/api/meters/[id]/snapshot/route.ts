import getRuntime from '@/lib/getRuntime';

export const dynamic = 'force-dynamic';

interface ParamsInterface {
    params: Promise<{id: string}>;
}

// the camera picture as it comes, cached a few minutes; ?refresh=1 asks the camera again
export async function GET(request: Request, {params}: ParamsInterface): Promise<Response> {
    const {id}    = await params;
    const runtime = getRuntime();
    const meter   = await runtime.settings.getMeter(id);
    if (meter === null) {
        return new Response('Not found', {status: 404});
    }

    try {
        const bytes = await runtime.snapshot(meter, new URL(request.url).searchParams.get('refresh') === '1');

        return new Response(Buffer.from(bytes), {headers: {'Cache-Control': 'no-store', 'Content-Type': 'image/jpeg'}});
    }
    catch (error) {
        return new Response(error instanceof Error ? error.message : 'Camera not reachable', {status: 502});
    }
}
