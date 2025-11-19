import axios from "axios";

export async function sendMessage(to, text){
  const url = `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION || 'v17.0'}/${process.env.WHATSAPP_PHONE_ID}/messages`;
  return axios.post(url, {
    messaging_product: "whatsapp",
    to,
    type: "text",
    text: { body: text }
  },{
    headers:{
      Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
      "Content-Type": "application/json"
    }
  });
}
