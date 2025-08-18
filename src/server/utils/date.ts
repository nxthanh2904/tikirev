// TODO: Replace this with date date-fns

// TODO - we should be explicit that this is date utils specifically for dealing with the
// simple yyyy-mm-dd structure we're using
export class DateUtils {
  public static toDateString(date: Date) {
    const formatted = date.toISOString().split("T")[0];
    if (!formatted) throw new Error("Invalid date");
    return formatted;
  }

  public static toMonthAndYear(date?: Date) {
    const normalisedDate = this.normalizeToMidnightUTC(date ?? this.getToday());
    return {
      month: normalisedDate.getUTCMonth() + 1,
      year: normalisedDate.getUTCFullYear(),
    };
  }

  public static toDateStrings(dates: Date[]) {
    return dates.map((date) => this.toDateString(date));
  }

  public static datesBetween(start: Date, end: Date) {
    const normalizedStart = this.normalizeToMidnightUTC(start);
    const normalizedEnd = this.normalizeToMidnightUTC(end);
    const dates = [];
    let current = new Date(normalizedStart);

    while (current <= normalizedEnd) {
      dates.push(new Date(current));
      current.setUTCDate(current.getUTCDate() + 1);
    }

    return dates;
  }

  public static normalizeToMidnightUTC(date: Date): Date {
    const dateString = date.toISOString().split("T")[0];
    return new Date(dateString + "T00:00:00.000Z");
  }

  public static getToday(): Date {
    return this.normalizeToMidnightUTC(new Date());
  }

  public static addDays(date: Date, days: number): Date {
    const normalized = this.normalizeToMidnightUTC(date);
    const result = new Date(normalized);
    result.setUTCDate(result.getUTCDate() + days);
    return result;
  }

  public static getStartOfMonth(date?: Date): Date {
    const targetDate = date
      ? this.normalizeToMidnightUTC(date)
      : this.getToday();
    const result = new Date(targetDate);
    result.setUTCDate(1);
    return result;
  }

  public static getEndOfMonth(date?: Date): Date {
    const targetDate = date
      ? this.normalizeToMidnightUTC(date)
      : this.getToday();
    const result = new Date(targetDate);
    result.setUTCMonth(result.getUTCMonth() + 1, 0);
    return result;
  }

  public static getDateFromYearAndMonth(year: number, month: number): Date {
    return new Date(Date.UTC(year, month - 1, 1));
  }
}
