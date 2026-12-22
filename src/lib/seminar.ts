/**
 * An AI seminar, a special block of a weekend, is a row whose title starts with "AI seminar" (Carlos, 22 December
 * 2026). The agenda and its hover preview highlight it, as the master spreadsheet's conditional format does.
 */
export const isSeminar = (title: string): boolean => /^AI seminar/i.test(title);
