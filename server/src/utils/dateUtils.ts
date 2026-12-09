export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMonthKey(date: Date = new Date()): string {
  return getLocalDateKey(date).slice(0, 7);
}

export function getOffsetDateKey(daysOffset: number, fromDate: Date = new Date()): string {
  const target = new Date(fromDate);
  target.setDate(target.getDate() + daysOffset);
  return getLocalDateKey(target);
}

export function getLastNDates(n: number, fromDate: Date = new Date()): string[] {
  const result: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    result.push(getOffsetDateKey(-i, fromDate));
  }
  return result;
}
