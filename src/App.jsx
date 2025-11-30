import { useEffect, useRef } from "react";
import nipplejs from "nipplejs";
import mqtt from "mqtt";
import "./App.css"; // AQUI ESTARA EL DISEÑO BONITO

// ================== MQTT CONNECT ==================
const client = mqtt.connect("wss://d21fe0ca.ala.us-east-1.emqxsl.com:8084/mqtt", {
  username: "guilebaldo",
  password: "Mate4432",
});

export default function App() {
  const zoneRef = useRef(null);
  let lastCmd = "stop";

  function send(cmd) {
    if (cmd !== lastCmd) {
      client.publish("car/command", cmd);
      lastCmd = cmd;
      console.log("📨", cmd);
    }
  }

  useEffect(() => {
    const joystick = nipplejs.create({
      zone: zoneRef.current,
      mode: "static",
      position: { left: "50%", top: "50%" },
      color: "#00E5FF",
      size: 180,
      restOpacity: 1
    });

    joystick.on("move", (_, data) => {
      if (!data?.angle) return;
      const angle = data.angle.degree;
      if (angle > 45 && angle < 135) send("forward");
      else if (angle > 225 && angle < 315) send("backward");
      else if (angle > 135 && angle < 225) send("right");
      else send("left");
    });

    joystick.on("end", () => send("stop"));
  }, []);

  return (
    <div className="container">

    <div className="screen">
      <h1 className="title">ESP32 REMOTE CAR</h1>

      <div className="joystick-container">
        <div ref={zoneRef} className="joystick-zone" />
      </div>

      <p className="hint">Mantén presionado y arrastra para mover el carrito</p>
    </div>
    </div>
  );
}
