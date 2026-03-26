import { registerAs } from '@nestjs/config';
export default registerAs('throttleDB', () => ({
  URI: process.env.DB_LOGS_URI,
}));
