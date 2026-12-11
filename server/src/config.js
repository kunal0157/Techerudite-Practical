const { PORT, MONGODB_URI, JWT_SECRET, APP_TIMEZONE, COOKIE_SECURE } = process.env;

if (!JWT_SECRET || JWT_SECRET.length < 16) {
  throw new Error('JWT_SECRET is required and must be at least 16 characters');
}

export const config = {
  port: Number(PORT) || 4000,
  mongoUri: MONGODB_URI || 'mongodb://127.0.0.1:27017/mini-calendly',
  jwtSecret: JWT_SECRET,
  timeZone: APP_TIMEZONE || 'Asia/Kolkata',
  cookieSecure: COOKIE_SECURE === 'true',
};
