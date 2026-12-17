'use client';

import completeSetup from '@/action/completeSetup';
import SubmitButton from '@/component/ui/SubmitButton';
import {IconArrowLeft, IconArrowRight, IconCheck} from '@tabler/icons-react';
import {useTranslations} from 'next-intl';
import {useState} from 'react';

interface SetupWizardStepInterface {
    content: React.ReactNode;
    id: string;
    title: string;
}

interface SetupWizardPropsInterface {
    steps: SetupWizardStepInterface[];
}

// all steps live in one form, only the current one is visible; the last step saves everything
export default function SetupWizard({steps}: SetupWizardPropsInterface): React.JSX.Element {
    const t                  = useTranslations('setup');
    const [current, setStep] = useState(0);
    const last               = current === steps.length - 1;

    const go = (index: number): void => {
        setStep(Math.min(steps.length - 1, Math.max(0, index)));
        window.scrollTo({behavior: 'smooth', top: 0});
    };

    // Enter in a field submits the form: before the last step it only goes on
    const submit = (event: React.FormEvent<HTMLFormElement>): void => {
        if (last === false) {
            event.preventDefault();
            go(current + 1);
        }
    };

    return (
        <form action={completeSetup} className="form" onSubmit={submit}>
            <ol className="wizard-steps">
                {steps.map((step, index) => (
                    <li key={step.id} aria-current={index === current ? 'step' : undefined} className={index < current ? 'is-done' : undefined}>
                        <button type="button" onClick={() => go(index)}>
                            <span className="wizard-number">{index < current ? <IconCheck size={14} stroke={2.5} aria-hidden="true"/> : String(index + 1).padStart(2, '0')}</span>
                            <span>{step.title}</span>
                        </button>
                    </li>
                ))}
            </ol>
            {steps.map((step, index) => (
                <div key={step.id} className="stack" hidden={index !== current}>
                    {step.content}
                </div>
            ))}
            <div className="form-actions">
                {current > 0 ? (
                    <button className="button" type="button" onClick={() => go(current - 1)}>
                        <IconArrowLeft size={18} stroke={1.75} aria-hidden="true"/>{t('Back')}
                    </button>
                ) : null}
                {last ? (
                    <SubmitButton><IconCheck size={18} stroke={1.75} aria-hidden="true"/>{t('Finish setup')}</SubmitButton>
                ) : (
                    <button className="button is-primary" type="button" onClick={() => go(current + 1)}>
                        {t('Next')}<IconArrowRight size={18} stroke={1.75} aria-hidden="true"/>
                    </button>
                )}
            </div>
        </form>
    );
}
