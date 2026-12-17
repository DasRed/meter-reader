import checkModels from '@/action/checkModels';
import saveSettingsSections from '@/action/saveSettingsSections';
import selectModel from '@/action/selectModel';
import FormSectionView from '@/component/form/FormSectionView';
import Notice from '@/component/ui/Notice';
import Section from '@/component/ui/Section';
import SubmitButton from '@/component/ui/SubmitButton';
import ModelSourceEnum from '@/enum/ModelSourceEnum';
import getRuntime from '@/lib/getRuntime';
import SettingsFormSections from '@/service/form/SettingsFormSections';
import {IconDownload, IconRefresh} from '@tabler/icons-react';
import type {Metadata} from 'next';
import {getFormatter, getTranslations} from 'next-intl/server';

interface PagePropsInterface {
    searchParams: Promise<{error?: string; saved?: string}>;
}

export async function generateMetadata(): Promise<Metadata> {
    return {title: (await getTranslations('navigation'))('Models')};
}

export default async function ModelsPage({searchParams}: PagePropsInterface): Promise<React.JSX.Element> {
    const {error, saved} = await searchParams;
    const runtime        = getRuntime();
    const t              = await getTranslations('models');
    const format         = await getFormatter();
    if (runtime.models.lastCheck === null) {
        try {
            await runtime.models.checkForUpdates();
        }
        catch {
            // shown below as catalog error
        }
    }

    const settings = await runtime.settings.get();
    const used     = [...new Set(settings.meters.flatMap((meter) => [meter.recognition.digitModel, meter.recognition.analogModel]))];
    const statuses = await runtime.models.statuses(used);
    const check    = runtime.models.lastCheck;

    return (
        <>
            <div className="page-head">
                <div>
                    <span className="eyebrow">{t('AI-on-the-edge')}</span>
                    <h1>{t('Models')}</h1>
                </div>
                <form action={checkModels}>
                    <SubmitButton className="button"><IconRefresh size={18} stroke={1.75} aria-hidden="true"/>{t('Check for updates')}</SubmitButton>
                </form>
            </div>
            <Notice error={error} saved={saved}/>
            <p className="meta" style={{marginBottom: '1.5rem'}}>
                {check === null ? t('The repository was not checked yet') : t('Checked {time}', {time: format.relativeTime(check, new Date())})}
                {runtime.models.catalogError === null ? '' : ` · ${runtime.models.catalogError}`}
            </p>
            {statuses.map((status, index) => (
                <Section key={status.type} id={status.type} index={index + 1} title={status.type}>
                    <span className="cluster small">
                        {status.used ? <span className="badge">{t('in use')}</span> : <span className="badge is-muted">{t('not used')}</span>}
                        {status.updateAvailable ? <span className="badge is-signal">{t('Update available')}</span> : null}
                        {status.pinned ? <span className="badge is-muted">{t('pinned')}</span> : null}
                    </span>
                    <dl className="facts">
                        <dt>{t('File')}</dt>
                        <dd className="mono small">{status.file ?? t('none')}</dd>
                        <dt>{t('Version')}</dt>
                        <dd className="mono small">{status.version ?? (status.source === ModelSourceEnum.URL ? t('own URL') : '–')}</dd>
                        <dt>{t('Installed')}</dt>
                        <dd className="small">{status.installed ? t('yes, {size} KB', {size: Math.round((status.size ?? 0) / 1024)}) : t('no')}</dd>
                        <dt>{t('Newest')}</dt>
                        <dd className="mono small">{status.latest ?? '–'}</dd>
                        {status.shape === null ? null : (
                            <>
                                <dt>{t('Input')}</dt>
                                <dd className="mono small">{status.shape}</dd>
                            </>
                        )}
                    </dl>
                    {status.error === null ? null : <div className="notice is-error small">{status.error}</div>}
                    {status.available.length === 0 && check !== null && runtime.models.catalogError === null ? <p className="field-hint">{t('The repository has no file of this type; load one by URL')}</p> : null}
                    {status.updateAvailable && status.latest !== null ? (
                        <form action={selectModel}>
                            <input type="hidden" name="type" value={status.type}/>
                            <input type="hidden" name="source" value={ModelSourceEnum.CATALOG}/>
                            <input type="hidden" name="file" value={status.latest}/>
                            <SubmitButton><IconDownload size={18} stroke={1.75} aria-hidden="true"/>{t('Install {file}', {file: status.latest})}</SubmitButton>
                        </form>
                    ) : null}
                    <details>
                        <summary className="small" style={{cursor: 'pointer'}}>{t('Choose another version')}</summary>
                        <div className="stack" style={{marginTop: '0.8rem'}}>
                            {status.available.length === 0 ? null : (
                                <form action={selectModel} className="cluster" style={{flexWrap: 'nowrap'}}>
                                    <input type="hidden" name="type" value={status.type}/>
                                    <input type="hidden" name="source" value={ModelSourceEnum.CATALOG}/>
                                    <select className="select" name="file" defaultValue={status.file ?? ''} aria-label={t('Version of the repository')}>
                                        {status.available.map((file) => <option key={file} value={file}>{status.installedOther.includes(file) ? t('{file} (on disk)', {file}) : file}</option>)}
                                    </select>
                                    <SubmitButton className="button">{t('Install')}</SubmitButton>
                                </form>
                            )}
                            <form action={selectModel} className="cluster" style={{flexWrap: 'nowrap'}}>
                                <input type="hidden" name="type" value={status.type}/>
                                <input type="hidden" name="source" value={ModelSourceEnum.URL}/>
                                <input className="input" name="url" type="url" placeholder="https://…/model.tflite" defaultValue={status.source === ModelSourceEnum.URL ? status.url : ''} aria-label={t('Own model URL')}/>
                                <SubmitButton className="button">{t('Load')}</SubmitButton>
                            </form>
                            <span className="field-hint">{t('A version you choose here is pinned: the automatic update leaves it alone until you install the newest again')}</span>
                            <span className="field-hint">{t('An own TFLite file needs the same inputs and outputs as the models of AI-on-the-edge')}</span>
                        </div>
                    </details>
                </Section>
            ))}
            <form action={saveSettingsSections} className="form">
                <input type="hidden" name="form" value="models"/>
                {SettingsFormSections.models().map((section, index) => <FormSectionView key={section.id} index={statuses.length + index + 1} section={section} values={settings}/>)}
                <div className="form-actions">
                    <SubmitButton>{t('Save')}</SubmitButton>
                </div>
            </form>
        </>
    );
}
