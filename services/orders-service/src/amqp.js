// services/orders-service/src/amqp.js
import amqplib from 'amqplib';

export async function createChannel(url, exchange, queue, routingKey, retries = 10, delayMs = 3000) {
  for (let i = 1; i <= retries; i++) {
    try {
      const conn = await amqplib.connect(url);
      const ch = await conn.createChannel();

      // Exchange e Queue
      await ch.assertExchange(exchange, 'topic', { durable: true });
      await ch.assertQueue(queue, { durable: true });
      await ch.bindQueue(queue, exchange, routingKey);

      console.log(`[orders] AMQP connected (try ${i}) - queue '${queue}' bound to '${routingKey}'`);
      return { conn, ch };
    } catch (err) {
      console.error(`[orders] AMQP connection failed (try ${i}): ${err.message}`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw new Error('Failed to connect to RabbitMQ after retries');
}
