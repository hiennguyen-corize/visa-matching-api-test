export const getStartAndEndDate = (
  month: number,
  year: number,
): { startDate: string; endDate: string } => {
  if (month < 1 || month > 12) {
    throw new Error('Invalid month');
  }

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0);

  const formatDate = (date: Date): string => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${year}-${month}-${day} 00:00:00.000000`;
  };

  return {
    startDate: formatDate(start),
    endDate: formatDate(end),
  };
};

export const getEndDate = (date: string): string => {
  const endDate = new Date(date);
  endDate.setDate(endDate.getDate() + 1);
  return endDate.toISOString();
};

export const compareDate = (startDate: string, endDate: string): boolean => {
  const startDateTime = new Date(startDate);
  const endDateTime = new Date(endDate);

  return startDateTime.getTime() <= endDateTime.getTime();
};

export const MONTH_OF_YEAR = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const isFutureDate = (input: string | Date): boolean => {
  return new Date(input) > new Date();
};

export const startOfLocalDay = (date: Date) => {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};
