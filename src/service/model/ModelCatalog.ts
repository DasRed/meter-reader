import type ModelTypeEnum from '@/enum/ModelTypeEnum';
import type CatalogModelInterface from '@/model/catalog/CatalogModelInterface';
import ModelFileName from '@/service/model/ModelFileName';

interface GitHubContentInterface {
    download_url: string | null;
    name: string;
    size: number;
    type: string;
}

interface ModelCatalogConstructorOptionInterface {
    token: string;
}

/** Lists the .tflite files of a GitHub folder (by default the models of AI-on-the-edge). */
export default class ModelCatalog {
    protected checkedAt: Date | null = null;
    protected entries: CatalogModelInterface[] = [];
    protected lastError: string | null = null;
    protected readonly token: string;

    get error(): string | null {
        return this.lastError;
    }

    get lastCheck(): Date | null {
        return this.checkedAt;
    }

    get models(): CatalogModelInterface[] {
        return [...this.entries];
    }

    constructor({token}: ModelCatalogConstructorOptionInterface) {
        this.token = token;
    }

    find(file: string): CatalogModelInterface | null {
        return this.entries.find((entry) => entry.file === file) ?? null;
    }

    /** Newest file of a type; with the same quantization if there is one. */
    latest(type: ModelTypeEnum, quantized: boolean | null): CatalogModelInterface | null {
        const candidates = this.ofType(type);
        const same       = candidates.filter((entry) => quantized === null || entry.quantized === quantized);

        return (same.length > 0 ? same : candidates)[0] ?? null;
    }

    /** Files of a type, newest first, quantized before not quantized of the same version. */
    ofType(type: ModelTypeEnum): CatalogModelInterface[] {
        return this.entries
                   .filter((entry) => entry.type === type)
                   .toSorted((a, b) => b.version - a.version || Number(b.quantized) - Number(a.quantized));
    }

    async refresh(repository: string, branch: string, folder: string): Promise<CatalogModelInterface[]> {
        const url     = `https://api.github.com/repos/${repository}/contents/${folder.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(branch)}`;
        const headers: Record<string, string> = {accept: 'application/vnd.github+json', 'user-agent': 'meter-reader'};
        if (this.token !== '') {
            headers.authorization = `Bearer ${this.token}`;
        }

        try {
            const response = await fetch(url, {cache: 'no-store', headers, signal: AbortSignal.timeout(20000)});
            if (response.ok === false) {
                throw new Error(`GitHub answered ${response.status} for ${repository}/${folder}`);
            }

            const contents = (await response.json()) as GitHubContentInterface[];
            this.entries   = contents.flatMap((content) => {
                const info = content.type === 'file' ? ModelFileName.parse(content.name) : null;
                if (info === null || content.download_url === null) {
                    return [];
                }

                return [{...info, downloadURL: content.download_url, file: content.name, size: content.size}];
            });
            this.checkedAt = new Date();
            this.lastError = null;
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            throw error;
        }

        return this.models;
    }
}
