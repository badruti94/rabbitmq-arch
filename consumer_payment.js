import { connect } from 'amqplib';

const connection = await connect('amqp://admin:admin@localhost:5672');
const channel = await connection.createChannel();

const queueName = 'payment_queue';
await channel.prefetch();

console.log(`Payment Service siap memproses dari ${queueName}...`);

channel.consume(queueName, (message) => {
    if (message !== null) {
        const payload = JSON.parse(message.content.toString());
        console.log(`\n[Payment] Memproses pembayaran untuk pesanan ${payload.orderId}...`);

        const isApiGatewaySuccess = false;

        setTimeout(() => {
            if (isApiGatewaySuccess) {
                console.log(`[Payment] SUKSES. Saldo terpotong`);
                channel.ack(message);
            } else {
                console.error(`[Payment] ERROR! API Gateway gangguan.`);
                
                // channel.nack(message, multiple, requeue)
                // Ubah parameter ketiga (requeue) menjadi FALSE!
                channel.nack(message, false, false);
            }
        }, 1000);

    }
}, { noAck: false });
