import AppError from './AppError.js';

/**
 * Normalizes a date input (YYYY-MM-DD or ISO string) into a YYYY-MM-DD key
 * and a UTC midnight Date object to guarantee consistent date indexing.
 */
export const normalizeDate = (input) => {
  if (!input) {
    const today = new Date();
    const dateKey = today.toISOString().slice(0, 10);
    return { dateKey, date: new Date(`${dateKey}T00:00:00.000Z`) };
  }

  const raw = String(input).trim();
  const match = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  let dateKey;
  if (match) {
    dateKey = match[1];
  } else {
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError('Invalid date format. Expected YYYY-MM-DD.', 400);
    }
    dateKey = parsed.toISOString().slice(0, 10);
  }

  const normalized = new Date(`${dateKey}T00:00:00.000Z`);
  if (Number.isNaN(normalized.getTime()) || normalized.toISOString().slice(0, 10) !== dateKey) {
    throw new AppError('Invalid calendar date provided.', 400);
  }

  return { dateKey, date: normalized };
};

export const getTodayKey = () => new Date().toISOString().slice(0, 10);
