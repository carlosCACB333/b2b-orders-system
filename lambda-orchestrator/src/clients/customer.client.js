const { config } = require("../config");
const { InternalServerErrorException } = require("../exceptions/HttpException");

class CustomerClient {
  constructor(correlationId) {
    this.baseURL = config.customerApiUrl;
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
        "Failed to communicate with customer service"
      );
    }
  }

  async getCustomerById(customerId) {
    const response = await this.fetchWithTimeout(
      `${this.baseURL}/internal/customers/${customerId}`
    );
    const json = await response.json();
    if (json.success) {
      return json.data;
    }
    return null;
  }
}

module.exports = { CustomerClient };
