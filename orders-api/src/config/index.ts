export const ROOT_PATH = process.cwd();

const {
  ORDERS_API_ENV = 'development',
  ORDERS_API_PORT = 8080,
  LOG_DIR = `${ROOT_PATH}/logs`,
  ORIGIN = '*',
  JWT_SECRET = '',
  JWT_EXPIRES_IN,
  SERVICE_TOKEN,
  CUSTOMERS_API_URL,
} = process.env;

export const config = {
  nodeEnv: ORDERS_API_ENV,
  port: ORDERS_API_PORT,
  logDir: LOG_DIR,
  logFormat: ':method :url :status :response-time ms - :res[content-length] [correlation-id: :correlation-id]',
  origin: ORIGIN,
  jwt: {
    secret: JWT_SECRET,
    expiresIn: JWT_EXPIRES_IN,
  },
  customerService: {
    url: CUSTOMERS_API_URL!,
    token: SERVICE_TOKEN,
  },
  idempotency: {
    ttlHours: 1,
  },
};
