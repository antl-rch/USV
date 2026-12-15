import type { EmployeeAccessSheet } from '../types/index.ts';

// Keep the initial sheet in memory between the creation page and the employee profile.
let pending: { id: number; sheet: EmployeeAccessSheet } | undefined;

export function prepareEmployeeAccessSheet(id: number, sheet: EmployeeAccessSheet): void {
  const entry = { id, sheet };
  pending = entry;
  window.setTimeout(() => {
    if (pending === entry) pending = undefined;
  }, 30_000);
}

export function takeEmployeeAccessSheet(id: number): EmployeeAccessSheet | undefined {
  if (id !== pending?.id) return undefined;
  const { sheet } = pending;
  pending = undefined;
  return sheet;
}

export function createEmployeeAccessSheetUrl(sheet: EmployeeAccessSheet): string {
  const bytes = Uint8Array.from(atob(sheet.pdf_base64), (character) => character.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
}
