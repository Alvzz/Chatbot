import express from "express";
import dotenv from "dotenv";
import { handleIncomingMessage } from "./flow.js";
import "./scheduler.js";

dotenv.config();

const app = express();
app.use(express.json());

// WEBHOOK VALIDATION (META)
app.get("/webhook", (req,res)=>{
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if(mode && token === process.env.WHATSAPP_VERIFY_TOKEN){
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
});

// WEBHOOK RECEBENDO MENSAGENS
app.post("/webhook", async (req,res)=>{
  try {
    const entry = req.body.entry?.[0].changes?.[0].value?.messages?.[0] || req.body; // accept direct message object for testing
    if(entry){
      await handleIncomingMessage(entry);
    }
  } catch (e) {
    console.error("Erro:", e);
  }

  res.sendStatus(200);
});

// SERVIDOR
const port = process.env.PORT || 3000;
app.listen(port, ()=>{
  console.log("Bot rodando na porta", port);
});
