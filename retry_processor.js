import { connect } from 'amqplib';

const connection = await connect('amqp://admin:admin@localhost:5672');
const channel = await connection.createChannel();

const dlqName = 'payment_dead_letter_queue';

await channel.prefetch(1);

console.log(`[Retry processor] Memulai pemindahan pesan dari ${dlqName}...`);


const queueInformation = await channel.checkQueue(dlqName);
let messageCount = queueInformation.messageCount;

if(messageCount === 0){
    console.log(`[Retry Processor] Tidak ada pesan gagal di DLQ. Proses selesai.`);
    await channel.close();
    await connection.close();
    process.exit(0);
}

channel.consume(dlqName, (message) => {
    if (message !== null) {
        const contentString = message.content.toString();
        console.log(`[Moving] Mengembalikan data ke antrean utama: ${contentString}`);
        
        channel.publish('shop.topic', 'order.created', message.content, {
            persistent: true,
        });

        channel.ack(message);

        messageCount--;

        if(messageCount === 0){
            console.log('\n[Success] Semua pesan gagal telah berhasil dikembalikan ke antrean utama.');
            setTimeout( async () => {
                await channel.close();
                await connection.close();
                console.log('[Retry Processor] Koneksi ditutup dengan bersih.');
                process.exit(0);
            }, 500);
        }
    }
}, { noAck: false });