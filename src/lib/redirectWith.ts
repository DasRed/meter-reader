import {redirect} from 'next/navigation';

// back to a page after a server action, with the result in the query; the anchor keeps the scroll position
export default function redirectWith(path: string, result: {error: unknown} | {saved: string}, anchor: string = ''): never {
    const separator = path.includes('?') ? '&' : '?';
    const message   = 'error' in result ? (result.error instanceof Error ? result.error.message : String(result.error)) : '';
    const query     = 'error' in result ? `error=${encodeURIComponent(message)}` : `saved=${encodeURIComponent(result.saved)}`;

    redirect(`${path}${separator}${query}${anchor === '' ? '' : `#${anchor}`}`);
}
