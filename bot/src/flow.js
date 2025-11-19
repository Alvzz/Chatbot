import { sendMessage } from "./whatsapp.js";
import { db } from "./db.js";
import { getAvailableFridays, createTeamsEvent } from "./graph.js";

// simple in-memory state per phone (for demo). For production persist state in DB.
const userState = new Map();

export async function handleIncomingMessage(msg){
  const from = msg.from;
  const text = (msg.text?.body || '').trim();

  if(!userState.has(from)){
    userState.set(from, { step: "nome" });
    await sendMessage(from, "Olá! 👋 Sou o assistente de agendamentos. Qual é o seu nome completo?");
    return;
  }

  const state = userState.get(from);

  if(state.step === "nome"){
    state.nome = text;
    state.step = "visitantes";
    await sendMessage(from, "Quantas pessoas irão na visita?");
    return;
  }

  if(state.step === "visitantes"){
    const n = parseInt(text);
    if(isNaN(n) || n <= 0){
      await sendMessage(from, "Por favor informe o número de visitantes (ex: 2)");
      return;
    }
    state.visitantes = n;
    state.step = "calcados";
    await sendMessage(from, "Informe as numerações dos calçados separados por vírgula (ex: 38,41)");
    return;
  }

  if(state.step === "calcados"){
    state.calcados = text.split(',').map(s=>s.trim());
    state.step = "datas";
    await sendMessage(from, "Verificando sextas-feiras disponíveis (13h,14h,15h) nas próximas semanas...");
    const options = await getAvailableFridays({weeks:4});
    if(options.length === 0){
      await sendMessage(from, "No momento não há vagas disponíveis nas próximas 4 semanas. Deseja entrar na lista de espera? Responda SIM ou NAO.");
      state.step = "waiting_list";
      return;
    }
    state.options = options;
    let msg = "Escolha uma opção (responda com o número):\n";
    options.slice(0,6).forEach((o,i)=>{
      msg += `${i+1} - Sexta, ${o.date} às ${o.time}\n`;
    });
    await sendMessage(from, msg);
    return;
  }

  if(state.step === "waiting_list"){
    if(text.toLowerCase() === "sim"){
      // persist to DB as waiting
      await db.query("INSERT INTO agendamentos (telefone,nome,visitantes,calcados,status) VALUES ($1,$2,$3,$4,$5)",
        [from, state.nome || null, state.visitantes || null, JSON.stringify(state.calcados || []), "waiting"]);
      userState.delete(from);
      await sendMessage(from, "Você foi adicionado à lista de espera. Avisaremos quando houver disponibilidade.");
    } else {
      userState.delete(from);
      await sendMessage(from, "Tudo bem. Se quiser agendar depois, me chame.");
    }
    return;
  }

  if(state.step === "datas"){
    const idx = parseInt(text) - 1;
    const chosen = state.options?.[idx];
    if(!chosen){
      await sendMessage(from, "Opção inválida. Responda com o número da opção.");
      return;
    }
    state.chosen = chosen;
    state.step = "confirm";
    await sendMessage(from, `Você escolheu Sexta, ${chosen.date} às ${chosen.time}. Digite 1 para CONFIRMAR ou 2 para CANCELAR.`);
    return;
  }

  if(state.step === "confirm"){
    if(text === "1"){
      // re-check and create event
      const event = await createTeamsEvent({
        date: state.chosen.date,
        time: state.chosen.time,
        nome: state.nome || 'Cliente',
        visitantes: state.visitantes || 1,
        calcados: state.calcados || []
      });
      await db.query("INSERT INTO agendamentos (telefone,nome,visitantes,calcados,data,hora,id_evento_teams,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
        [from, state.nome, state.visitantes, JSON.stringify(state.calcados), state.chosen.date, state.chosen.time, event.id, "confirmed"]);
      await sendMessage(from, `✅ Visita confirmada para Sexta, ${state.chosen.date} às ${state.chosen.time}. Você receberá lembretes 24h e 2h antes.`);
      userState.delete(from);
    } else {
      userState.delete(from);
      await sendMessage(from, "Agendamento cancelado. Se quiser reagendar escreva AGENDAR.");
    }
    return;
  }

  // global commands
  if(text.toLowerCase() === "agendar"){
    userState.set(from, { step: "nome" });
    await sendMessage(from, "Ok! Qual seu nome?");
    return;
  }

  await sendMessage(from, "Desculpe, não entendi. Escreva AGENDAR para iniciar um agendamento.");
}
