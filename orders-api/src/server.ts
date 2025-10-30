import { App } from './app';
import { OrderRoute } from './routes/order.route';
import { ProductRoute } from './routes/product.route';

const app = new App([new ProductRoute(), new OrderRoute()]);

app.listen();
