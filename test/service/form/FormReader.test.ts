import FormFieldTypeEnum from '@/enum/FormFieldTypeEnum';
import type FormSectionInterface from '@/model/form/FormSectionInterface';
import FormReader from '@/service/form/FormReader';
import {describe, expect, it} from 'vitest';

const SECTIONS: FormSectionInterface[] = [{
    fields: [
        {label: 'Enabled', name: 'enabled', type: FormFieldTypeEnum.CHECK},
        {label: 'Interval', max: 86400, min: 10, name: 'source.interval', type: FormFieldTypeEnum.NUMBER},
        {label: 'Gamma', max: 3, min: 0.1, name: 'image.gamma', step: 0.05, type: FormFieldTypeEnum.RANGE},
        {label: 'Rotation', name: 'image.rotation', options: [{label: '0°', value: '0'}, {label: '180°', value: '180'}], type: FormFieldTypeEnum.SELECT},
        {label: 'Password', name: 'source.password', type: FormFieldTypeEnum.PASSWORD},
        {label: 'Name', name: 'name', type: FormFieldTypeEnum.TEXT},
    ],
    id:     'test',
    title:  'Test',
}];
const TARGET = {enabled: true, image: {gamma: 1, rotation: 0}, name: 'Water', source: {interval: 300, password: 'secret'}};

function form(entries: [string, string][]): FormData {
    const data = new FormData();
    for (const [name, value] of entries) {
        data.append(name, value);
    }

    return data;
}

describe('FormReader', () => {
    it('writes the values onto a copy', () => {
        const data   = form([['enabled', 'false'], ['source.interval', '60'], ['image.gamma', '1,4'], ['image.rotation', '180'], ['name', ' Heat ']]);
        const result = FormReader.apply(TARGET, data, SECTIONS);

        expect(result).toEqual({enabled: false, image: {gamma: 1.4, rotation: 180}, name: 'Heat', source: {interval: 60, password: 'secret'}});
        expect(TARGET.enabled).toBe(true);
    });

    it('takes the checkbox over its hidden false', () => {
        expect(FormReader.apply({...TARGET, enabled: false}, form([['enabled', 'false'], ['enabled', 'true']]), SECTIONS).enabled).toBe(true);
    });

    it('clamps and rounds numbers and keeps the old value on bad input', () => {
        expect(FormReader.apply(TARGET, form([['source.interval', '1']]), SECTIONS).source.interval).toBe(10);
        expect(FormReader.apply(TARGET, form([['source.interval', '99.6']]), SECTIONS).source.interval).toBe(100);
        expect(FormReader.apply(TARGET, form([['source.interval', 'abc']]), SECTIONS).source.interval).toBe(300);
        expect(FormReader.apply(TARGET, form([['source.interval', '']]), SECTIONS).source.interval).toBe(300);
    });

    it('accepts only offered options', () => {
        expect(FormReader.apply(TARGET, form([['image.rotation', '45']]), SECTIONS).image.rotation).toBe(0);
    });

    it('keeps the stored password if the field stays empty', () => {
        expect(FormReader.apply(TARGET, form([['source.password', '']]), SECTIONS).source.password).toBe('secret');
        expect(FormReader.apply(TARGET, form([['source.password', 'new']]), SECTIONS).source.password).toBe('new');
    });
});
