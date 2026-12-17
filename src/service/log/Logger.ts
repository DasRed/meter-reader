import LogLevelEnum from '@/enum/LogLevelEnum';
import type LogEntryInterface from '@/model/LogEntryInterface';

const LEVEL_ORDER: Record<LogLevelEnum, number> = {
    [LogLevelEnum.DEBUG]: 10,
    [LogLevelEnum.INFO]:  20,
    [LogLevelEnum.WARN]:  30,
    [LogLevelEnum.ERROR]: 40,
};

/** Writes to the console and keeps the latest entries in memory for the UI. */
export default class Logger {
    protected readonly buffer: LogEntryInterface[];
    protected readonly level: LogLevelEnum;
    protected readonly limit: number;
    protected readonly scope: string;

    constructor(level: LogLevelEnum, scope: string = 'app', buffer: LogEntryInterface[] = [], limit: number = 500) {
        this.level  = level;
        this.scope  = scope;
        this.buffer = buffer;
        this.limit  = limit;
    }

    child(scope: string): Logger {
        return new Logger(this.level, scope, this.buffer, this.limit);
    }

    debug(message: string): void {
        this.write(LogLevelEnum.DEBUG, message);
    }

    entries(): LogEntryInterface[] {
        return this.buffer.toReversed();
    }

    error(message: string, error?: unknown): void {
        this.write(LogLevelEnum.ERROR, error === undefined ? message : `${message}: ${Logger.errorMessage(error)}`);
    }

    static errorMessage(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }

    info(message: string): void {
        this.write(LogLevelEnum.INFO, message);
    }

    warn(message: string, error?: unknown): void {
        this.write(LogLevelEnum.WARN, error === undefined ? message : `${message}: ${Logger.errorMessage(error)}`);
    }

    protected write(level: LogLevelEnum, message: string): void {
        if (LEVEL_ORDER[level] < LEVEL_ORDER[this.level]) {
            return;
        }

        const time = new Date().toISOString();
        this.buffer.push({level, message, scope: this.scope, time});
        if (this.buffer.length > this.limit) {
            this.buffer.splice(0, this.buffer.length - this.limit);
        }

        const line = `${time} ${level.toUpperCase().padEnd(5)} [${this.scope}] ${message}`;
        if (level === LogLevelEnum.ERROR || level === LogLevelEnum.WARN) {
            console.error(line);

            return;
        }
        console.log(line);
    }
}
