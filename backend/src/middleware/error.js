import { ZodError } from 'zod';
import { HttpError } from '../utils/ownership.js';

function describeIssue(issue) {
  const field = issue.path?.join('.') || 'данные';
  // zod 4 использует origin/format, zod 3 — type/validation; поддерживаем оба
  const kind = issue.origin || issue.type;
  if (issue.code === 'too_small') {
    return kind === 'string'
      ? `Поле «${field}»: не менее ${issue.minimum} символов`
      : `Поле «${field}»: значение не меньше ${issue.minimum}`;
  }
  if (issue.code === 'too_big') {
    return kind === 'string'
      ? `Поле «${field}»: не более ${issue.maximum} символов`
      : `Поле «${field}»: значение не больше ${issue.maximum}`;
  }
  const format = issue.format || issue.validation;
  if (format === 'email') return `Поле «${field}»: некорректный email`;
  if (issue.code === 'invalid_type') return `Поле «${field}»: неверный тип значения`;
  return `Поле «${field}»: ${issue.message}`;
}

export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    const messages = err.issues.map(describeIssue);
    return res.status(400).json({ error: messages.join('; '), details: err.issues });
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
}