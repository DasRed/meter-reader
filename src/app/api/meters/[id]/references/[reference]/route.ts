import getRuntime from '@/lib/getRuntime';

export const dynamic = 'force-dynamic';

interface ParamsInterface {
    params: Promise<{id: string; reference: string}>;
}

// pixels of an alignment reference
export async function GET(_request: Request, {params}: ParamsInterface): Promise<Response> {
    const {id, reference} = await params;
    try {
        const bytes = await getRuntime().images.readReference(id, reference);
        if (bytes !== null) {
            return new Response(Buffer.from(bytes), {headers: {'Cache-Control': 'no-store', 'Content-Type': 'image/jpeg'}});
        }
    }
    catch {
        // invalid names end as 404
    }

    return new Response('Not found', {status: 404});
}
