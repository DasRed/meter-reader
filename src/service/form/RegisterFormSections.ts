import FormFieldTypeEnum from '@/enum/FormFieldTypeEnum';
import MaxRateTypeEnum from '@/enum/MaxRateTypeEnum';
import type FormSectionInterface from '@/model/form/FormSectionInterface';

const CHECK  = FormFieldTypeEnum.CHECK;
const NUMBER = FormFieldTypeEnum.NUMBER;
const SELECT = FormFieldTypeEnum.SELECT;
const TEXT   = FormFieldTypeEnum.TEXT;

/** The settings of one register of a meter; the field names point into registers.<index>. */
export default class RegisterFormSections {
    static all(index: number): FormSectionInterface[] {
        const path = `registers.${index}`;

        return [
            {
                fields: [
                    {hint: 'For example high tariff; empty on a meter with one register', label: 'Name', name: `${path}.name`, type: TEXT},
                    {hint: 'Object id of the value sensor; it must not exist in Home Assistant yet', label: 'Entity id', name: `${path}.entityId`, type: TEXT},
                ],
                id:     `register-${index}-general`,
                title:  'Register',
            },
            {
                description: 'How the positions become one number',
                fields:      [
                    {hint: 'Moves the decimal point; -3 puts the last three positions behind it', label: 'Decimal shift', max: 8, min: -8, name: `${path}.value.decimalShift`, step: 1, type: NUMBER},
                    {hint: 'Pointer value from which the digit before the pointers counts as turning', label: 'Transition start', max: 9.9, min: 5, name: `${path}.value.transitionStart`, step: 0.1, type: NUMBER},
                    {hint: 'Adds the fraction of the last position as one more decimal', label: 'Extended resolution', name: `${path}.value.extendedResolution`, type: CHECK},
                    {hint: 'Unreadable leading positions are dropped instead of failing', label: 'Ignore leading unreadable positions', name: `${path}.value.ignoreLeadingNaN`, type: CHECK},
                    {hint: 'The digit before the first pointer turns with the pointer instead of jumping', label: 'Last digit turns continuously', name: `${path}.value.continuousLastDigit`, type: CHECK},
                    {hint: 'A pointer just past a digit still counts as the digit before while the next lower pointer stands between 5 and 9', label: 'Check pointer carry', name: `${path}.value.analogCarryCheck`, type: CHECK},
                ],
                id:          `register-${index}-value`,
                title:       'Value',
            },
            {
                description: 'Protects Home Assistant from misread values',
                fields:      [
                    {hint: 'Largest allowed change, 0 = no limit', label: 'Largest change', min: 0, name: `${path}.plausibility.maxRate`, step: 0.0001, type: NUMBER},
                    {
                        label:   'Largest change per',
                        name:    `${path}.plausibility.maxRateType`,
                        options: [{label: 'Minute', value: MaxRateTypeEnum.PER_MINUTE}, {label: 'Reading', value: MaxRateTypeEnum.ABSOLUTE}],
                        type:    SELECT,
                    },
                    {hint: 'Off: a lower value than the previous one is rejected', label: 'Allow falling values', name: `${path}.plausibility.allowNegative`, type: CHECK},
                    {hint: 'Changes up to this many steps of the last decimal are ignored, 0 = off', label: 'Jitter threshold', max: 9, min: 0, name: `${path}.plausibility.changeThreshold`, step: 1, type: NUMBER},
                    {hint: 'A rejected value is accepted after it was read this often in a row, 0 = never', label: 'Accept after rejections', max: 1000, min: 0, name: `${path}.plausibility.acceptAfterRejections`, step: 1, type: NUMBER},
                    {hint: 'Minutes after which the previous value is no longer used, 0 = always', label: 'Previous value valid for', min: 0, name: `${path}.plausibility.previousValueMaxAgeMinutes`, step: 1, type: NUMBER},
                    {hint: 'Unreadable positions (N) are taken from the previous value', label: 'Fill unreadable positions', name: `${path}.plausibility.usePreviousForNaN`, type: CHECK},
                ],
                id:          `register-${index}-plausibility`,
                title:       'Plausibility',
            },
        ];
    }
}
