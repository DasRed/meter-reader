import type MeterInterface from '@/model/meter/MeterInterface';
import type MeterRuntimeStatusInterface from '@/model/MeterRuntimeStatusInterface';
import type Logger from '@/service/log/Logger';

interface SchedulerConstructorOptionInterface {
    logger: Logger;
    run: (meterId: string) => Promise<void>;
}

interface PlanInterface {
    interval: number;
    nextRun: number;
    timer: NodeJS.Timeout;
}

/** Reads every active meter in its interval; a reading never overlaps with the previous one of the same meter. */
export default class Scheduler {
    protected readonly logger: Logger;
    protected readonly plans: Map<string, PlanInterface> = new Map();
    protected readonly run: (meterId: string) => Promise<void>;
    protected readonly running: Set<string> = new Set();

    constructor({logger, run}: SchedulerConstructorOptionInterface) {
        this.logger = logger;
        this.run    = run;
    }

    /** Plans the meters anew; a meter keeps its next run if its interval did not change. */
    apply(meters: MeterInterface[]): void {
        const active = meters.filter((meter) => meter.enabled && meter.source.url !== '' && meter.recognition.regions.length > 0);

        for (const [meterId, plan] of this.plans) {
            const meter = active.find((entry) => entry.id === meterId);
            if (meter === undefined || meter.source.intervalSeconds * 1000 !== plan.interval) {
                clearTimeout(plan.timer);
                this.plans.delete(meterId);
            }
        }

        for (const meter of active) {
            if (this.plans.has(meter.id) === false) {
                // spread the first readings a little, the cameras need their flash one after another
                this.plan(meter.id, Math.max(10, meter.source.intervalSeconds) * 1000, 5000 + this.plans.size * 3000);
            }
        }
    }

    /** Reads a meter now, unless it is reading already. Returns false in that case. */
    async now(meterId: string): Promise<boolean> {
        if (this.running.has(meterId)) {
            return false;
        }

        this.running.add(meterId);
        try {
            await this.run(meterId);
        }
        catch (error) {
            this.logger.error(`${meterId}: reading crashed`, error);
        }
        finally {
            this.running.delete(meterId);
        }

        return true;
    }

    protected plan(meterId: string, interval: number, delay: number): void {
        const timer = setTimeout(() => void this.tick(meterId, interval), delay);
        timer.unref();
        this.plans.set(meterId, {interval, nextRun: Date.now() + delay, timer});
    }

    status(meterId: string): MeterRuntimeStatusInterface {
        const plan = this.plans.get(meterId);

        return {nextRun: plan === undefined ? null : new Date(plan.nextRun).toISOString(), running: this.running.has(meterId)};
    }

    stop(): void {
        for (const plan of this.plans.values()) {
            clearTimeout(plan.timer);
        }
        this.plans.clear();
    }

    protected async tick(meterId: string, interval: number): Promise<void> {
        const started = Date.now();
        await this.now(meterId);

        // planned again only if nobody removed or replaced the plan meanwhile
        if (this.plans.get(meterId)?.interval === interval) {
            this.plan(meterId, interval, Math.max(1000, interval - (Date.now() - started)));
        }
    }
}
