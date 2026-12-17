import FormFieldTypeEnum from '@/enum/FormFieldTypeEnum';
import MaxRateTypeEnum from '@/enum/MaxRateTypeEnum';
import MeterKindEnum from '@/enum/MeterKindEnum';
import ModelTypeEnum from '@/enum/ModelTypeEnum';
import type FormSectionInterface from '@/model/form/FormSectionInterface';

const CHECK  = FormFieldTypeEnum.CHECK;
const NUMBER = FormFieldTypeEnum.NUMBER;
const RANGE  = FormFieldTypeEnum.RANGE;
const SELECT = FormFieldTypeEnum.SELECT;
const TEXT   = FormFieldTypeEnum.TEXT;

/** Every setting of a meter except regions and references, which have their own editor. */
export default class MeterFormSections {
    static all(): FormSectionInterface[] {
        return [
            {
                fields: [
                    {label: 'Name', name: 'name', type: TEXT},
                    {
                        label:   'Kind',
                        name:    'kind',
                        options: [
                            {label: 'Water', value: MeterKindEnum.WATER},
                            {label: 'Gas', value: MeterKindEnum.GAS},
                            {label: 'Electricity', value: MeterKindEnum.ELECTRICITY},
                            {label: 'Heat', value: MeterKindEnum.HEAT},
                            {label: 'Other', value: MeterKindEnum.OTHER},
                        ],
                        type:    SELECT,
                    },
                    {hint: 'Off: the meter is neither read nor published', label: 'Enabled', name: 'enabled', type: CHECK},
                ],
                id:     'general',
                title:  'General',
            },
            {
                description: 'Where the camera picture comes from; ESPHome serves it at http://CAMERA-IP:8081/ with the camera web server',
                fields:      [
                    {label: 'Snapshot URL', name: 'source.url', placeholder: 'http://192.168.1.50:8081/', type: TEXT, wide: true},
                    {hint: 'Only for cameras with HTTP basic auth', label: 'Username', name: 'source.username', type: TEXT},
                    {hint: 'Leave empty to keep the stored one', label: 'Password', name: 'source.password', type: FormFieldTypeEnum.PASSWORD},
                    {hint: 'Seconds between two readings', label: 'Interval', min: 10, name: 'source.intervalSeconds', step: 1, type: NUMBER},
                    {hint: 'Seconds to wait for the picture', label: 'Timeout', max: 300, min: 1, name: 'source.timeoutSeconds', step: 1, type: NUMBER},
                    {label: 'Retries', max: 10, min: 0, name: 'source.retries', step: 1, type: NUMBER},
                    {hint: 'Seconds between two attempts', label: 'Pause between retries', max: 600, min: 0, name: 'source.retryDelaySeconds', step: 1, type: NUMBER},
                ],
                id:          'source',
                title:       'Camera',
            },
            {
                description: 'Turns the picture so that the digits stand upright; regions and references are drawn on the turned picture',
                fields:      [
                    {
                        label:   'Rotation',
                        name:    'image.rotation',
                        options: [{label: '0°', value: '0'}, {label: '90°', value: '90'}, {label: '180°', value: '180'}, {label: '270°', value: '270'}],
                        type:    SELECT,
                    },
                    {hint: 'Degrees clockwise on top of the rotation', label: 'Fine rotation', max: 45, min: -45, name: 'image.fineRotation', step: 0.1, type: RANGE},
                    {label: 'Mirror horizontally', name: 'image.mirrorHorizontal', type: CHECK},
                    {label: 'Mirror vertically', name: 'image.mirrorVertical', type: CHECK},
                    {hint: 'For the stored pictures and the picture sent to Home Assistant', label: 'JPEG quality', max: 100, min: 30, name: 'image.jpegQuality', step: 1, type: RANGE},
                ],
                id:          'image',
                title:       'Picture',
            },
            {
                description: 'Applied to the whole picture before the regions are cut out',
                fields:      [
                    {hint: 'Stretches the darkest and brightest percent to black and white', label: 'Auto contrast', name: 'image.adjustment.autoContrast', type: CHECK},
                    {label: 'Brightness', max: 100, min: -100, name: 'image.adjustment.brightness', step: 1, type: RANGE},
                    {label: 'Contrast', max: 100, min: -100, name: 'image.adjustment.contrast', step: 1, type: RANGE},
                    {hint: 'Above 1 brightens dark areas', label: 'Gamma', max: 5, min: 0.2, name: 'image.adjustment.gamma', step: 0.05, type: RANGE},
                    {label: 'Saturation', max: 100, min: -100, name: 'image.adjustment.saturation', step: 1, type: RANGE},
                    {label: 'Sharpness', max: 100, min: 0, name: 'image.adjustment.sharpness', step: 1, type: RANGE},
                    {label: 'Grayscale', name: 'image.adjustment.grayscale', type: CHECK},
                    {label: 'Invert', name: 'image.adjustment.invert', type: CHECK},
                ],
                id:          'adjustment',
                title:       'Image adjustments',
            },
            {
                description: 'Finds the reference marks in every picture and moves and turns it, so the regions fit even if the camera moved a little',
                fields:      [
                    {label: 'Alignment', name: 'image.alignment.enabled', type: CHECK},
                    {hint: 'Pixels the references are searched around their position', label: 'Search range', max: 300, min: 1, name: 'image.alignment.searchRange', step: 1, type: NUMBER},
                    {hint: 'Mean difference per pixel above which the reading fails, 0 = no limit', label: 'Largest difference', max: 255, min: 0, name: 'image.alignment.maxDifference', step: 0.5, type: NUMBER},
                ],
                id:          'alignment',
                title:       'Alignment',
            },
            {
                description: 'Which models read the regions; the versions are chosen on the page Models',
                fields:      [
                    {
                        label:   'Model for digits',
                        name:    'recognition.digitModel',
                        options: [
                            {label: 'dig-class100: tenths of a digit (recommended)', value: ModelTypeEnum.DIG_CLASS100},
                            {label: 'dig-cont: continuous', value: ModelTypeEnum.DIG_CONT},
                            {label: 'dig-class11: whole digits only', value: ModelTypeEnum.DIG_CLASS11},
                        ],
                        type:    SELECT,
                    },
                    {
                        label:   'Model for pointers',
                        name:    'recognition.analogModel',
                        options: [
                            {label: 'ana-cont: continuous (recommended)', value: ModelTypeEnum.ANA_CONT},
                            {label: 'ana-class100: tenths of a turn', value: ModelTypeEnum.ANA_CLASS100},
                        ],
                        type:    SELECT,
                    },
                    {hint: 'Stretches the contrast of every region on its own, helps with uneven light', label: 'Normalize regions', name: 'recognition.normalizeRegions', type: CHECK},
                    {hint: 'dig-cont only: below this the digit counts as unreadable (N)', label: 'Confidence threshold', max: 1, min: 0, name: 'recognition.confidenceThreshold', step: 0.05, type: RANGE},
                ],
                id:          'recognition',
                title:       'Recognition',
            },
            {
                description: 'How the positions become one number',
                fields:      [
                    {hint: 'Moves the decimal point; -3 puts the last three positions behind it', label: 'Decimal shift', max: 8, min: -8, name: 'value.decimalShift', step: 1, type: NUMBER},
                    {hint: 'Pointer value from which the digit before the pointers counts as turning', label: 'Transition start', max: 9.9, min: 5, name: 'value.transitionStart', step: 0.1, type: NUMBER},
                    {hint: 'Adds the fraction of the last position as one more decimal', label: 'Extended resolution', name: 'value.extendedResolution', type: CHECK},
                    {hint: 'Unreadable leading positions are dropped instead of failing', label: 'Ignore leading unreadable positions', name: 'value.ignoreLeadingNaN', type: CHECK},
                    {hint: 'The digit before the first pointer turns with the pointer instead of jumping', label: 'Last digit turns continuously', name: 'value.continuousLastDigit', type: CHECK},
                ],
                id:          'value',
                title:       'Value',
            },
            {
                description: 'Protects Home Assistant from misread values',
                fields:      [
                    {hint: 'Largest allowed change, 0 = no limit', label: 'Largest change', min: 0, name: 'plausibility.maxRate', step: 0.0001, type: NUMBER},
                    {
                        label:   'Largest change per',
                        name:    'plausibility.maxRateType',
                        options: [{label: 'Minute', value: MaxRateTypeEnum.PER_MINUTE}, {label: 'Reading', value: MaxRateTypeEnum.ABSOLUTE}],
                        type:    SELECT,
                    },
                    {hint: 'Off: a lower value than the previous one is rejected', label: 'Allow falling values', name: 'plausibility.allowNegative', type: CHECK},
                    {hint: 'Changes up to this many steps of the last decimal are ignored, 0 = off', label: 'Jitter threshold', max: 9, min: 0, name: 'plausibility.changeThreshold', step: 1, type: NUMBER},
                    {hint: 'A rejected value is accepted after it was read this often in a row, 0 = never', label: 'Accept after rejections', max: 1000, min: 0, name: 'plausibility.acceptAfterRejections', step: 1, type: NUMBER},
                    {hint: 'Minutes after which the previous value is no longer used, 0 = always', label: 'Previous value valid for', min: 0, name: 'plausibility.previousValueMaxAgeMinutes', step: 1, type: NUMBER},
                    {hint: 'Unreadable positions (N) are taken from the previous value', label: 'Fill unreadable positions', name: 'plausibility.usePreviousForNaN', type: CHECK},
                ],
                id:          'plausibility',
                title:       'Plausibility',
            },
            {
                description: 'Entities that MQTT discovery creates for this meter',
                fields:      [
                    {label: 'Publish to Home Assistant', name: 'homeAssistant.enabled', type: CHECK},
                    {hint: 'Object id of the value sensor; it must not exist in Home Assistant yet', label: 'Entity id', name: 'homeAssistant.entityId', type: TEXT},
                    {label: 'Unit', name: 'homeAssistant.unit', placeholder: 'm³', type: TEXT},
                    {
                        label:   'Device class',
                        name:    'homeAssistant.deviceClass',
                        options: [
                            {label: 'water', value: 'water'},
                            {label: 'gas', value: 'gas'},
                            {label: 'energy', value: 'energy'},
                            {label: 'volume', value: 'volume'},
                            {label: 'None', value: ''},
                        ],
                        type:    SELECT,
                    },
                    {
                        hint:    'total_increasing for the energy dashboard',
                        label:   'State class',
                        name:    'homeAssistant.stateClass',
                        options: [{label: 'total_increasing', value: 'total_increasing'}, {label: 'total', value: 'total'}, {label: 'measurement', value: 'measurement'}],
                        type:    SELECT,
                    },
                    {label: 'Icon', name: 'homeAssistant.icon', placeholder: 'mdi:water', type: TEXT},
                    {hint: 'Decimals Home Assistant shows', label: 'Precision', max: 6, min: 0, name: 'homeAssistant.precision', step: 1, type: NUMBER},
                    {hint: 'Adds an image entity with the processed picture', label: 'Send picture', name: 'homeAssistant.publishImage', type: CHECK},
                ],
                id:          'homeAssistant',
                title:       'Home Assistant',
            },
        ];
    }
}
