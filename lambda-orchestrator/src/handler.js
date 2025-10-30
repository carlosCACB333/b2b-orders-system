const uuid = require("uuid");
const { config } = require("./config");
const {
  HttpException,
  NotFoundException,
  InternalServerErrorException,
} = require("./exceptions/HttpException");
const { CustomerClient } = require("./clients/customer.client");
const { OrderClient } = require("./clients/order.client");

exports.createAndConfirmOrder = async (event) => {
  let correlationId = null;
  try {
    const body = JSON.parse(event.body);
    const customerId = body.customer_id;
    const idempotencyKey = body.idempotency_key;
    correlationId = body.correlation_id || uuid.v4();

    const customerClient = new CustomerClient(correlationId);
    const customer = await customerClient.getCustomerById(customerId);

    if (!customer) {
      throw new NotFoundException("Customer not found");
    }

    const orderClient = new OrderClient(correlationId);
    const orderData = {
      customerId,
      items: body.items.map((item) => ({
        productId: item.product_id,
        qty: item.qty,
      })),
    };

    const order = await orderClient.createOrder(orderData, idempotencyKey);

    if (!order) {
      throw new InternalServerErrorException("Order creation failed");
    }

    const confirmedOrder = await orderClient.confirmOrder(
      order.id,
      idempotencyKey
    );

    if (!confirmedOrder) {
      throw new InternalServerErrorException("Order confirmation failed");
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Order created successfully",
        success: true,
        correlationId,
        data: confirmedOrder,
      }),
    };
  } catch (error) {
    const status = error instanceof HttpException ? error.status : 500;
    const message =
      error instanceof HttpException
        ? error.message
        : "Internal Server Error in Lambda Orchestrator";

    return {
      statusCode: status,
      body: JSON.stringify({
        statusCode: status,
        success: false,
        message,
        correlationId,
      }),
    };
  }
};
