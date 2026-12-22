export const number = (n: number) => n.toLocaleString('es-UY');
export const percent = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)} %` : '–');
export const count = (n: number, one: string, many: string) => `${number(n)} ${n === 1 ? one : many}`;
export const times = (n: number) => count(n, 'vez', 'veces');
export const duration = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1).replace('.', ',')} s`);
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0] ?? '').join('').toUpperCase();
export const nameOf = (p: { name: string | null; email?: string | null }) => p.name || p.email || 'Sin nombre';
