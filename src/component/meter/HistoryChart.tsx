'use client';

import {Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';

interface HistoryChartPropsInterface {
    decimals: number;
    label: string;
    locale: string;
    points: {time: string; value: number}[];
}

// accepted values of a register over time; colours come from meter.css, the time zone from the browser
export default function HistoryChart({decimals, label, locale, points}: HistoryChartPropsInterface): React.JSX.Element | null {
    if (points.length < 2) {
        return null;
    }

    const data   = points.map((point) => ({time: Date.parse(point.time), value: point.value}));
    const number = new Intl.NumberFormat(locale, {maximumFractionDigits: decimals, minimumFractionDigits: decimals});
    const span   = data[data.length - 1].time - data[0].time;
    const short  = span < 2 * 24 * 60 * 60 * 1000
                   ? new Intl.DateTimeFormat(locale, {hour: '2-digit', minute: '2-digit'})
                   : new Intl.DateTimeFormat(locale, {day: '2-digit', month: '2-digit'});
    const long   = new Intl.DateTimeFormat(locale, {dateStyle: 'short', timeStyle: 'short'});

    return (
        <div className="chart" role="img" aria-label={label}>
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{bottom: 0, left: 8, right: 24, top: 8}}>
                    <CartesianGrid className="chart-grid" vertical={false}/>
                    <XAxis dataKey="time" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={(time: number) => short.format(time)} minTickGap={32}/>
                    <YAxis
                        allowDecimals={decimals > 0}
                        domain={['auto', 'auto']}
                        tickFormatter={(value: number) => number.format(value)}
                        width="auto"
                    />
                    <Tooltip
                        formatter={(value) => number.format(Number(value))}
                        labelFormatter={(time) => long.format(Number(time))}
                        separator=" "
                        wrapperClassName="chart-tooltip"
                    />
                    <Area className="chart-series" dataKey="value" isAnimationActive={false} name="" type="linear"/>
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}
