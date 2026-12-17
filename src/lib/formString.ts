// a text field of a form, empty if missing
export default function formString(data: FormData, name: string): string {
    const value = data.get(name);

    return typeof value === 'string' ? value.trim() : '';
}
