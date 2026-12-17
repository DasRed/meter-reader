import type FormSectionInterface from '@/model/form/FormSectionInterface';
import SettingsFormSections from '@/service/form/SettingsFormSections';

interface SetupStepInterface {
    id: string;
    sections: FormSectionInterface[];
    /** Translation key of the namespace setup */
    title: string;
}

/** The steps of the setup wizard and their fields; the welcome step has none. */
export default class SetupFormSections {
    static all(): FormSectionInterface[] {
        return SetupFormSections.steps().flatMap((step) => step.sections);
    }

    static steps(): SetupStepInterface[] {
        return [
            {id: 'welcome', sections: [], title: 'Welcome'},
            {id: 'mqtt', sections: SettingsFormSections.mqtt(), title: 'Home Assistant'},
            {id: 'storage', sections: [SettingsFormSections.storage()], title: 'Storage'},
            {id: 'models', sections: [SettingsFormSections.modelUpdates()], title: 'Models'},
            {id: 'reading', sections: [SettingsFormSections.reading()], title: 'Start'},
        ];
    }
}
