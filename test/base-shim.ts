// Test stand-in for @displayduck/base, whose runtime only exists inside the app.
export const signal = <T>(value: T) => Object.assign(() => value, { set: (next: T) => { value = next; } });
export class Widget<_C = unknown> {}
export type Signal<T> = (() => T) & { set(value: T): void };
export type WidgetConfigValues = Record<string, unknown>;
