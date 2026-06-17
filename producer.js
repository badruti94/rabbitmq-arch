import {connect} from 'amqplib';

const connection = await connect('amqp://admin:admin@localhost:5672');
const channel = await connection.createChannel();

const exchangeName = 'shop.topic';
const routingKey = 'order.created';

const orderPayload = {
    orderId: 'ORD-9914',
    userId: 'USR-003',
    amount: 16000,
    item: 'Mousepad',
};

channel.publish(exchangeName, routingKey, Buffer.from(JSON.stringify(orderPayload)), {
    persistent: true,
});


console.log(`[Producer] Pesanan ${orderPayload.orderId} diteruskan ke sistem.`);

setTimeout(async () => {
    await channel.close();
    await connection.close();
}, 500);