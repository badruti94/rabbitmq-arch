import { connect } from 'amqplib';

async function setup() {
    const connection = await connect('amqp://admin:admin@localhost:5672');
    const channel = await connection.createChannel();

    // 1. SETUP EXCHANGE UTAMA
    const mainExchange = 'shop.topic';
    await channel.assertExchange(mainExchange, 'topic', { durable: true });

    // 2. SETUP DEAD LETTER EXCHANGE & QUEUE (Ruang Karantina)
    const dlxName = 'shop.dlx';
    const dlqName = 'payment_dead_letter_queue'; // antrean untuk pesan gagal

    // Kita pakai direct exchange untuk DLX agar rutenya spesifik
    await channel.assertExchange(dlxName, 'direct', { durable: true });
    await channel.assertQueue(dlqName, { durable: true, arguments: { 'x-queue-type': 'quorum' } });
    await channel.bindQueue(dlqName, dlxName, 'payment.failed');

    // 3. SETUP ANTREAN UTAMA DENGAN ATURAN DLX
    // kita pasang "jebakan" di payment_queue
    await channel.assertQueue('payment_queue', {
        durable: true,
        arguments: {
            'x-queue-type': 'quorum',
            'x-dead-letter-exchange': dlxName,
            'x-dead-letter-routing-key': 'payment.failed' // dengan label ini
        },
    });
    await channel.bindQueue('payment_queue', mainExchange, 'order.created');

    console.log('[*] Infrastruktur antrean Online Shop berhasil dibuat.');
    await channel.close();
    await connection.close();
}

setup();