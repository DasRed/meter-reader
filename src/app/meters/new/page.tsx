import createMeter from '@/action/createMeter';
import MeterPreview from '@/component/preview/MeterPreview';
import Notice from '@/component/ui/Notice';
import Section from '@/component/ui/Section';
import SubmitButton from '@/component/ui/SubmitButton';
import MeterKindEnum from '@/enum/MeterKindEnum';
import type {Metadata} from 'next';
import {getTranslations} from 'next-intl/server';

interface PagePropsInterface {
    searchParams: Promise<{error?: string; saved?: string}>;
}

export async function generateMetadata(): Promise<Metadata> {
    return {title: (await getTranslations('meter'))('New meter')};
}

export default async function NewMeterPage({searchParams}: PagePropsInterface): Promise<React.JSX.Element> {
    const {error, saved} = await searchParams;
    const t              = await getTranslations('meter');
    const field          = await getTranslations('field');
    const kinds          = [
        {label: field('Water'), value: MeterKindEnum.WATER},
        {label: field('Gas'), value: MeterKindEnum.GAS},
        {label: field('Electricity'), value: MeterKindEnum.ELECTRICITY},
        {label: field('Heat'), value: MeterKindEnum.HEAT},
        {label: field('Other'), value: MeterKindEnum.OTHER},
    ];

    return (
        <>
            <div className="page-head">
                <div>
                    <span className="eyebrow">{t('Meter')}</span>
                    <h1>{t('New meter')}</h1>
                </div>
            </div>
            <div className="settings-layout">
                <MeterPreview formId="meter-new" meterId={null} regions={[]} registers={[]}/>
                <div className="settings-form">
                    <Notice error={error} saved={saved}/>
                    <form id="meter-new" action={createMeter} className="form">
                        <Section index={1} title={t('New meter')} description={t('Name, kind and camera; everything else follows in the settings and on the picture')}>
                            <div className="fields">
                                <div className="field">
                                    <label className="field-label" htmlFor="meter-name">{field('Name')}</label>
                                    <input id="meter-name" className="input" name="name" required placeholder={t('Water meter')}/>
                                </div>
                                <div className="field">
                                    <label className="field-label" htmlFor="meter-id">{t('Id')}</label>
                                    <input id="meter-id" className="input" name="id" required pattern="[a-z0-9][a-z0-9\-]{0,39}" placeholder="water"/>
                                    <span className="field-hint">{t('Lower case letters, digits and dashes; used in MQTT topics and entity ids, cannot be changed later')}</span>
                                </div>
                                <div className="field">
                                    <label className="field-label" htmlFor="meter-kind">{field('Kind')}</label>
                                    <select id="meter-kind" className="select" name="kind" defaultValue={MeterKindEnum.WATER}>
                                        {kinds.map((kind) => <option key={kind.value} value={kind.value}>{kind.label}</option>)}
                                    </select>
                                </div>
                                <div className="field is-wide">
                                    <label className="field-label" htmlFor="meter-url">{field('Snapshot URL')}</label>
                                    <input id="meter-url" className="input" name="url" type="url" placeholder="http://192.168.1.50:8081/"/>
                                    <span className="field-hint">{t('The address that returns a JPEG of the camera')}</span>
                                </div>
                            </div>
                        </Section>
                        <div className="form-actions">
                            <SubmitButton>{t('Create meter')}</SubmitButton>
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
}
