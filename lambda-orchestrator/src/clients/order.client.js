const { config } = require("../config");
const {
  InternalServerErrorException,
  HttpException,
} = require("../exceptions/HttpException");

class OrderClient {
  constructor(correlationId) {
    this.baseURL = config.orderApiUrl;
    this.timeout = 5000;
    this.correlationId = correlationId;
  }

  async fetchWithTimeout(url, options = {}) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "X-Correlation-Id": this.correlationId,
          Authorization: `Bearer ${config.serviceToken}`,
          ...options.headers,
        },
      });

      clearTimeout(timeoutId);

      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      throw new InternalServerErrorException(
        "Failed to communicate with Order service"
      );
    }
  }

  async createOrder(orderData, idempotencyKey) {
    const response = await this.fetchWithTimeout(`${this.baseURL}/orders`, {
      method: "POST",
      body: JSON.stringify(orderData),
      headers: {
        "X-Idempotency-Key": idempotencyKey,
      },
    });

    const json = await response.json();

    if (json.success) {
      return json.data;
    }

    this.throwOrderException(json);
  }

  async confirmOrder(orderId, idempotencyKey) {
    const response = await this.fetchWithTimeout(
      `${this.baseURL}/orders/${orderId}/confirm`,
      {
        method: "POST",
        headers: {
          "X-Idempotency-Key": idempotencyKey,
        },
      }
    );

    const json = await response.json();

    if (json.success) {
      return json.data;
    }

    this.throwOrderException(json);
  }

  throwOrderException(json) {
    throw new HttpException(
      json?.statusCode || 500,
      json?.message || "Operation failed"
    );
  }
}

module.exports = { OrderClient };
