import getRuntime from '@/lib/getRuntime';

export const dynamic = 'force-dynamic';

interface ParamsInterface {
    params: Promise<{id: string; image: string; variant: string}>;
}

// stored picture of a reading: raw from the camera or processed
export async function GET(_request: Request, {params}: ParamsInterface): Promise<Response> {
    const {id, image, variant} = await params;
    if (variant !== 'raw' && variant !== 'processed') {
        return new Response('Not found', {status: 404});
    }

    try {
        const bytes = await getRuntime().images.readReading(id, image, variant);
        if (bytes !== null) {
            return new Response(Buffer.from(bytes), {headers: {'Cache-Control': 'private, max-age=86400, immutable', 'Content-Type': 'image/jpeg'}});
        }
    }
    catch {
        // invalid names end as 404
    }

    return new Response('Not found', {status: 404});
}
