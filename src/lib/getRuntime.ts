import getConfig from '@/config/getConfig';
import Runtime from '@/service/runtime/Runtime';
import {readFileSync} from 'node:fs';
import path from 'node:path';

const KEY = Symbol.for('meter-reader.runtime');

function readVersion(): string {
    try {
        return (JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')) as {version?: string}).version ?? '0.0.0';
    }
    catch {
        return '0.0.0';
    }
}

/** The one runtime of the process; instrumentation and route bundles share it through globalThis. */
export default function getRuntime(): Runtime {
    const holder = globalThis as unknown as Record<symbol, Runtime | undefined>;
    holder[KEY] ??= new Runtime(getConfig(), readVersion());

    return holder[KEY];
}
