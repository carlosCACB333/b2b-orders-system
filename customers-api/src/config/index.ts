export const ROOT_PATH = process.cwd();

const {
  CUSTOMERS_API_ENV = 'development',
  CUSTOMERS_API_PORT = 8080,
  LOG_DIR = `${ROOT_PATH}/logs`,
  ORIGIN = '*',
  JWT_SECRET = '',
  JWT_EXPIRES_IN,
  SERVICE_TOKEN,
} = process.env;

export const config = {
  nodeEnv: CUSTOMERS_API_ENV,
  port: CUSTOMERS_API_PORT,
  logDir: LOG_DIR,
  logFormat: ':method :url :status :response-time ms - :res[content-length] [correlation-id: :correlation-id]',
  origin: ORIGIN,
  jwt: {
    secret: JWT_SECRET,
    expiresIn: JWT_EXPIRES_IN,
  },
  serviceToken: SERVICE_TOKEN,
  idempotency: {
    ttlHours: 1,
  },
};
