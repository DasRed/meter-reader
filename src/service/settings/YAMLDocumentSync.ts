import {isDeepStrictEqual} from 'node:util';
import {type Document, isMap, isNode, isScalar, type Pair, type YAMLMap} from 'yaml';

/**
 * Writes plain values into a YAML document and keeps its comments: only values that changed are replaced, keys that
 * are gone are removed, new keys are appended.
 */
export default class YAMLDocumentSync {
    protected static isObject(value: unknown): value is Record<string, unknown> {
        return typeof value === 'object' && value !== null && Array.isArray(value) === false;
    }

    protected static keyOf(pair: Pair): unknown {
        return isScalar(pair.key) ? pair.key.value : pair.key;
    }

    static sync(document: Document, value: Record<string, unknown>): void {
        if (isMap(document.contents) === false) {
            document.contents = document.createNode(value) as YAMLMap;

            return;
        }

        YAMLDocumentSync.syncMap(document, document.contents, value);
    }

    protected static syncMap(document: Document, map: YAMLMap, value: Record<string, unknown>): void {
        map.items = map.items.filter((pair) => Object.hasOwn(value, String(YAMLDocumentSync.keyOf(pair))));

        for (const [key, entry] of Object.entries(value)) {
            if (entry === undefined) {
                continue;
            }

            const pair = map.items.find((item) => YAMLDocumentSync.keyOf(item) === key);
            if (pair === undefined) {
                map.items.push(document.createPair(key, entry) as Pair);
                continue;
            }

            if (YAMLDocumentSync.isObject(entry) && isMap(pair.value)) {
                YAMLDocumentSync.syncMap(document, pair.value, entry);
                continue;
            }

            const current = isNode(pair.value) ? pair.value.toJS(document) : pair.value;
            if (isDeepStrictEqual(current, entry) === false) {
                pair.value = document.createNode(entry);
            }
        }
    }
}
