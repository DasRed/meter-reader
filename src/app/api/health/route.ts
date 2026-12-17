import getRuntime from '@/lib/getRuntime';

export const dynamic = 'force-dynamic';

// for the Docker health check and monitoring
export function GET(): Response {
    const runtime = getRuntime();

    return Response.json({healthy: true, mqtt: runtime.mqtt.status.connected, version: runtime.version}, {headers: {'Cache-Control': 'no-store'}});
}
