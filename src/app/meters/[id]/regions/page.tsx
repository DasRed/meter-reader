import MeterHeader from '@/component/meter/MeterHeader';
import RegionEditor from '@/component/regions/RegionEditor';
import Notice from '@/component/ui/Notice';
import getRuntime from '@/lib/getRuntime';
import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';
import RegisterName from '@/service/ui/RegisterName';
import type {Metadata} from 'next';
import {getTranslations} from 'next-intl/server';
import {notFound} from 'next/navigation';

interface PagePropsInterface {
    params: Promise<{id: string}>;
    searchParams: Promise<{error?: string; saved?: string}>;
}

export async function generateMetadata(): Promise<Metadata> {
    return {title: (await getTranslations('meter'))('Picture and regions')};
}

export default async function MeterRegionsPage({params, searchParams}: PagePropsInterface): Promise<React.JSX.Element> {
    const {id}           = await params;
    const {error, saved} = await searchParams;
    const meter          = await getRuntime().settings.getMeter(id);
    if (meter === null) {
        notFound();
    }

    const t                            = await getTranslations('meter');
    // only what the editor changes goes to the browser, never the camera password
    const layout: MeterLayoutInterface = {
        adjustment:       meter.image.adjustment,
        alignmentEnabled: meter.image.alignment.enabled,
        capture:          [],
        meterId:          meter.id,
        mirrorHorizontal: meter.image.mirrorHorizontal,
        mirrorVertical:   meter.image.mirrorVertical,
        normalizeRegions: meter.recognition.normalizeRegions,
        references:       meter.image.alignment.references,
        regions:          meter.recognition.regions,
        registers:        meter.registers.map((register, index) => ({id: register.id, label: RegisterName.of(register, index, (number) => t('Register {number}', {number}))})),
        rotation:         meter.image.rotation,
        searchRange:      meter.image.alignment.searchRange,
    };

    return (
        <>
            <MeterHeader current="regions" meter={meter}/>
            <Notice error={error} saved={saved}/>
            {meter.source.url === '' ? <div className="notice is-warning">{t('Enter the snapshot URL in the settings first')}</div> : null}
            <p className="muted small" style={{maxWidth: '60rem', paddingBlock: '1.5rem'}}>
                {t('Turn the picture until the digits stand upright, then draw one box per digit roll from the most to the least significant one; boxes fit best when the digit fills them with a small margin')}.
                {' '}
                {t('References are small, sharp marks next to the digits; with them every picture is aligned before reading')}.
                {meter.registers.length > 1 ? ` ${t('Choose the register before you draw; every register is composed from its own regions')}.` : ''}
            </p>
            <RegionEditor initial={layout}/>
        </>
    );
}
