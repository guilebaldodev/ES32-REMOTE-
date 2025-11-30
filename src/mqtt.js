import mqtt from "mqtt";

const brokerURL = "wss://d21fe0ca.ala.us-east-1.emqxsl.com:8084/mqtt";

export const client = mqtt.connect(brokerURL, {
  username: "guilebaldo",
  password: "Mate4432",
  reconnectPeriod: 1000, // reconexión automática
});

client.on("connect", () => {
  console.log("🔥 MQTT Web conectado");
});
client.on("error", (err) => console.log("❌ Error MQTT:", err));
