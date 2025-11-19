import axios from "axios";
import qs from "qs";

async function getToken(){
  const resp = await axios.post(
    `https://login.microsoftonline.com/${process.env.TENANT_ID}/oauth2/v2.0/token`,
    qs.stringify({
      client_id: process.env.CLIENT_ID,
      client_secret: process.env.CLIENT_SECRET,
      scope: "https://graph.microsoft.com/.default",
      grant_type: "client_credentials"
    }),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
  );
  return resp.data.access_token;
}

export async function getAvailableFridays({weeks = 4} = {}) {
  const token = await getToken();
  // get busy schedule for the calendar user for next `weeks` weeks
  const start = new Date().toISOString();
  const end = new Date(Date.now() + weeks*7*24*60*60*1000).toISOString();

  const url = `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(process.env.TEAMS_EMAIL)}/calendar/getSchedule`;
  const body = {
    schedules: [process.env.TEAMS_EMAIL],
    startTime: { dateTime: start, timeZone: process.env.TIMEZONE || 'America/Sao_Paulo' },
    endTime: { dateTime: end, timeZone: process.env.TIMEZONE || 'America/Sao_Paulo' },
    availabilityViewInterval: 60
  };
  const res = await axios.post(url, body, { headers: { Authorization: `Bearer ${token}` }});
  const busy = res.data.value?.[0]?.scheduleItems || [];

  // build candidate slots: next `weeks` weeks, Fridays at 13,14,15
  const options = [];
  const now = new Date();
  for(let d = 0; d < weeks*7; d++){
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
    if(day.getDay() === 5){ // Friday (Sunday=0)
      ["13:00","14:00","15:00"].forEach(time=>{
        const [h,m] = time.split(':').map(Number);
        const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, 0, 0);
        const end = new Date(start.getTime() + 60*60*1000);
        // check conflict
        const conflict = busy.find(b=>{
          const bs = new Date(b.start.dateTime);
          const be = new Date(b.end.dateTime);
          return (start < be) && (end > bs);
        });
        if(!conflict && start > now){
          options.push({ date: start.toISOString().split('T')[0], time });
        }
      });
    }
  }
  return options;
}

export async function createTeamsEvent({date, time, nome, visitantes, calcados}) {
  const token = await getToken();
  const hour = String(Number(time.split(':')[0]) + 1).padStart(2,'0') + ':00';
  const event = {
    subject: `Visita à obra - ${nome}`,
    start: { dateTime: `${date}T${time}`, timeZone: process.env.TIMEZONE || 'America/Sao_Paulo' },
    end:   { dateTime: `${date}T${hour}`, timeZone: process.env.TIMEZONE || 'America/Sao_Paulo' },
    location: { displayName: process.env.EVENT_LOCATION || 'Obra' },
    body: { contentType: "HTML", content: `Nome: ${nome}<br>Visitantes: ${visitantes}<br>Calçados: ${JSON.stringify(calcados)}` }
  };
  const url = `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(process.env.TEAMS_EMAIL)}/events`;
  const res = await axios.post(url, event, { headers: { Authorization: `Bearer ${token}` }});
  return res.data;
}
