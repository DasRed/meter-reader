import type LogLevelEnum from '@/enum/LogLevelEnum';

export default interface LogEntryInterface {
    level: LogLevelEnum;
    message: string;
    scope: string;
    /** ISO 8601 */
    time: string;
}
