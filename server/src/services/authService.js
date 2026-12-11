import { AppError, isDuplicateKey } from '../utils/errors.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

const publicUser = (user) => ({ id: String(user._id), name: user.name, email: user.email });

export function createAuthService({ User }) {
  return {
    async register({ name, email, password }) {
      try {
        const user = await User.create({ name, email, passwordHash: await hashPassword(password) });
        return publicUser(user);
      } catch (err) {
        if (isDuplicateKey(err)) throw new AppError(409, 'An account with this email already exists');
        throw err;
      }
    },

    async login({ email, password }) {
      const user = await User.findOne({ email }).lean();
      // Same message for both cases so emails cannot be probed through login.
      if (!user || !(await verifyPassword(password, user.passwordHash))) {
        throw new AppError(401, 'Invalid email or password');
      }
      return publicUser(user);
    },

    async findById(id) {
      const user = await User.findById(id).lean();
      if (!user) throw new AppError(401, 'Please log in again');
      return publicUser(user);
    },
  };
}
