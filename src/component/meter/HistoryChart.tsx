interface HistoryChartPropsInterface {
    decimals: number;
    label: string;
    locale: string;
    points: {time: string; value: number}[];
}

const WIDTH  = 640;
const HEIGHT = 220;
const LEFT   = 64;
const BOTTOM = 24;

// line of the accepted values over time, drawn on the server
export default function HistoryChart({decimals, label, locale, points}: HistoryChartPropsInterface): React.JSX.Element | null {
    if (points.length < 2) {
        return null;
    }

    const times  = points.map((point) => Date.parse(point.time));
    const values = points.map((point) => point.value);
    const first  = times[0];
    const span   = Math.max(1, times[times.length - 1] - first);
    let low      = Math.min(...values);
    let high     = Math.max(...values);
    if (high - low < 10 ** -decimals) {
        low  -= 10 ** -decimals;
        high += 10 ** -decimals;
    }

    const x      = (time: number): number => LEFT + (time - first) / span * (WIDTH - LEFT - 8);
    const y      = (value: number): number => 8 + (high - value) / (high - low) * (HEIGHT - BOTTOM - 16);
    const line   = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${x(times[index]).toFixed(1)},${y(point.value).toFixed(1)}`).join(' ');
    const area   = `${line} L${x(times[times.length - 1]).toFixed(1)},${HEIGHT - BOTTOM} L${LEFT},${HEIGHT - BOTTOM} Z`;
    const number = new Intl.NumberFormat(locale, {maximumFractionDigits: decimals, minimumFractionDigits: decimals});
    const date   = new Intl.DateTimeFormat(locale, {day: '2-digit', hour: '2-digit', minute: '2-digit', month: '2-digit', timeZone: 'Europe/Berlin'});
    const middle = (low + high) / 2;

    return (
        <svg className="chart" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" role="img" aria-label={label}>
            {[high, middle, low].map((value) => (
                <g key={value}>
                    <line className="chart-grid" x1={LEFT} x2={WIDTH} y1={y(value)} y2={y(value)}/>
                    <text x={LEFT - 6} y={y(value) + 4} textAnchor="end">{number.format(value)}</text>
                </g>
            ))}
            <path className="chart-area" d={area}/>
            <path className="chart-line" d={line}/>
            <text x={LEFT} y={HEIGHT - 6}>{date.format(first)}</text>
            <text x={WIDTH - 4} y={HEIGHT - 6} textAnchor="end">{date.format(times[times.length - 1])}</text>
        </svg>
    );
}
