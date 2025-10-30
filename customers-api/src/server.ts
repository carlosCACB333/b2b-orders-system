import { App } from './app';
import { CustomerRoute } from './routes/customer.route';
import { InternalRoute } from './routes/internal.route';

const app = new App([new CustomerRoute(), new InternalRoute()]);

app.listen();
