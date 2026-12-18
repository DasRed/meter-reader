import LocaleEnum from '@/enum/LocaleEnum';
import type FormSectionInterface from '@/model/form/FormSectionInterface';
import MeterFormSections from '@/service/form/MeterFormSections';
import RegisterFormSections from '@/service/form/RegisterFormSections';
import SettingsFormSections from '@/service/form/SettingsFormSections';
import SetupFormSections from '@/service/form/SetupFormSections';
import translation from '@/translation/index';
import {readdirSync, readFileSync, statSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';

const SOURCE = path.resolve(import.meta.dirname, '../../src');

// argument names of an ICU message, without the words inside plural branches
function argumentsOf(message: string): string[] {
    return [...message.matchAll(/(?<!(?:zero|one|two|few|many|other|=\d+) )\{(\w+)(?=[,}])/g)].map((match) => match[1]).toSorted();
}

function files(directory: string): string[] {
    return readdirSync(directory).flatMap((name) => {
        const file = path.join(directory, name);

        return statSync(file).isDirectory() ? files(file) : [file];
    });
}

// every key a form shows: titles, descriptions, labels, hints and option labels
function formKeys(sections: FormSectionInterface[]): string[] {
    return sections.flatMap((section) => [
        section.title,
        ...(section.description === undefined ? [] : [section.description]),
        ...section.fields.flatMap((field) => [
            field.label,
            ...(field.hint === undefined ? [] : [field.hint]),
            ...(field.options ?? []).map((option) => option.label),
        ]),
    ]);
}

describe('translation', () => {
    const english = translation[LocaleEnum.EN] as Record<string, Record<string, string>>;

    it.each(Object.values(LocaleEnum))('%s has exactly the keys and arguments of English', (locale) => {
        const messages = translation[locale] as Record<string, Record<string, string>>;
        expect(Object.keys(messages).toSorted()).toEqual(Object.keys(english).toSorted());
        for (const [namespace, keys] of Object.entries(english)) {
            expect({[namespace]: Object.keys(messages[namespace]).toSorted()}).toEqual({[namespace]: Object.keys(keys).toSorted()});
            for (const [key, value] of Object.entries(keys)) {
                expect({[`${namespace}: ${key}`]: argumentsOf(messages[namespace][key])}).toEqual({[`${namespace}: ${key}`]: argumentsOf(value)});
            }
        }
    });

    it('has no dot in a key, next-intl would read it as a path', () => {
        for (const keys of Object.values(english)) {
            expect(Object.keys(keys).filter((key) => key.includes('.'))).toEqual([]);
        }
    });

    it('knows every key of the forms', () => {
        const sections = [...MeterFormSections.all(), ...RegisterFormSections.all(0), ...SettingsFormSections.general(), ...SettingsFormSections.models(), ...SettingsFormSections.mqtt(), ...SetupFormSections.all()];
        const missing  = formKeys(sections).filter((key) => english.field[key] === undefined);

        // option labels without a translation are shown as they are, like the value total_increasing
        const options = new Set(sections.flatMap((section) => section.fields.flatMap((field) => (field.options ?? []).map((option) => option.label))));
        expect(missing.filter((key) => options.has(key) === false)).toEqual([]);
    });

    it('knows every key the code uses', () => {
        const missing: string[] = [];
        for (const file of files(SOURCE).filter((name) => /\.tsx?$/.test(name) && name.includes(`${path.sep}translation${path.sep}`) === false)) {
            const source = readFileSync(file, 'utf8');
            for (const [, name, namespace] of source.matchAll(/const\s+(\w+)\s*=\s*(?:await\s+)?(?:useTranslations|getTranslations)\('(\w+)'\)/g)) {
                for (const [, key] of source.matchAll(new RegExp(`(?<![\\w.])${name}(?:\\.rich|\\.has)?\\('((?:[^'\\\\]|\\\\.)*)'`, 'g'))) {
                    if (english[namespace]?.[key.replaceAll('\\\'', '\'')] === undefined) {
                        missing.push(`${path.relative(SOURCE, file)}: ${namespace}.${key}`);
                    }
                }
            }
        }
        expect(missing).toEqual([]);
    });
});
