import cron from "node-cron";
import { db } from "./db.js";
import { sendMessage } from "./whatsapp.js";

// runs every 30 minutes
cron.schedule("*/30 * * * *", async () => {
  try {
    const now = new Date();
    const res = await db.query("SELECT * FROM agendamentos WHERE status = 'confirmed'");
    for(const row of res.rows){
      if(!row.data || !row.hora) continue;
      const visitDate = new Date(`${row.data.toISOString().split('T')[0]}T${row.hora}`);
      const diff = visitDate - now;
      // 24h reminder (approx)
      if(diff <= 24*60*60*1000 + 60*1000 && diff > 24*60*60*1000 - 60*1000){
        await sendMessage(row.telefone, `📆 Lembrete: Sua visita à obra é amanhã às ${row.hora.slice(0,5)}.`);
      }
      // 2h reminder
      if(diff <= 2*60*60*1000 + 60*1000 && diff > 2*60*60*1000 - 60*1000){
        await sendMessage(row.telefone, `⏰ Lembrete: Sua visita começa em 2 horas às ${row.hora.slice(0,5)}. Endereço: ${process.env.EVENT_LOCATION || '[link]'} `);
      }
    }
  } catch (e) {
    console.error('Scheduler error', e);
  }
});
