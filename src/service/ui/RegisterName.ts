import type MeterRegisterInterface from '@/model/meter/MeterRegisterInterface';

/** The name a register is shown with: its own, or its number on the meter. */
export default class RegisterName {
    static of(register: Pick<MeterRegisterInterface, 'name'>, index: number, numbered: (number: number) => string): string {
        return register.name.trim() === '' ? numbered(index + 1) : register.name.trim();
    }
}
