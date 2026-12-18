import RegionKindEnum from '@/enum/RegionKindEnum';
import type RegionInterface from '@/model/meter/RegionInterface';
import type RegionResultInterface from '@/model/reading/RegionResultInterface';
import PositionText from '@/service/ui/PositionText';

interface ReadingPicturePropsInterface {
    alt: string;
    height: number;
    regions: RegionInterface[];
    results: RegionResultInterface[];
    src: string;
    width: number;
}

// processed picture of a reading with the regions and what was read in them
export default function ReadingPicture({alt, height, regions, results, src, width}: ReadingPicturePropsInterface): React.JSX.Element {
    const size = Math.max(14, Math.round(width / 70));

    return (
        <div className="editor-stage">
            <img src={src} alt={alt} width={width} height={height}/>
            <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
                {regions.map((region) => {
                    const result = results.find((entry) => entry.regionId === region.id);
                    const text   = result === undefined || result.value === null ? 'N' : PositionText.of(result.value);

                    return (
                        <g key={region.id}>
                            <rect className={region.kind === RegionKindEnum.ANALOG ? 'editor-box is-analog' : 'editor-box'} x={region.x} y={region.y} width={region.width} height={region.height} style={{cursor: 'default'}}/>
                            <text className="editor-label" x={region.x + 2} y={region.y - 6} fontSize={size}>{text}</text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}
