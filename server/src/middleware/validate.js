import { AppError } from '../utils/errors.js';

/** Validates req[source] and puts the parsed result on req.valid. */
export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const details = {};
    for (const issue of result.error.issues) details[issue.path[0] ?? 'form'] ??= issue.message;
    return next(new AppError(400, Object.values(details)[0], details));
  }
  req.valid = result.data;
  return next();
};
