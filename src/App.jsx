import { useEffect, useRef, useState } from "react";
import nipplejs from "nipplejs";
import mqtt from "mqtt";
import "./App.css";

const DEFAULT_STREAM_URL =
  "https://vdo.ninja/?view=ywAP5x9&autoplay=1&muted=1&playsinline=1";

// ✅ TU BROKER NUEVO
const MQTT_URL = "wss://v6f16106.ala.eu-central-1.emqxsl.com:8084/mqtt";

// ✅ PON AQUÍ LOS BUENOS (los que ya te conectan)
// Si usas .env, asegúrate de reiniciar npm run dev
const MQTT_USER = import.meta.env.VITE_MQTT_USERNAME || "guilebaldo";
const MQTT_PASS = import.meta.env.VITE_MQTT_PASSWORD || "mate4432";

// ✅ CLIENTE GLOBAL (como tu versión que sí funcionaba)
const client = mqtt.connect(MQTT_URL, {
  username: MQTT_USER,
  password: MQTT_PASS,
  reconnectPeriod: 1000,
  connectTimeout: 8000,
});

client.on("connect", () => console.log("✅ MQTT conectado"));
client.on("reconnect", () => console.log("🔁 MQTT reconectando"));
client.on("close", () => console.log("⚠️ MQTT cerrado"));
client.on("error", (e) => console.log("❌ MQTT error", e?.message || e));

export default function App() {
  const zoneRef = useRef(null);
  const lastCmdRef = useRef("stop");

  const [isConnected, setIsConnected] = useState(false);

  const [streamUrl, setStreamUrl] = useState(() => {
    const saved = localStorage.getItem("car_stream_url");
    return saved && saved.trim() ? saved : DEFAULT_STREAM_URL;
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draftUrl, setDraftUrl] = useState(streamUrl);

  function send(cmd) {
    if (cmd !== lastCmdRef.current) {
      client.publish("car/command", cmd);
      lastCmdRef.current = cmd;
      console.log("📨", cmd);
    }
  }

  // Estado conectado/desconectado (simple)
  useEffect(() => {
    const onConnect = () => setIsConnected(true);
    const onClose = () => setIsConnected(false);

    client.on("connect", onConnect);
    client.on("close", onClose);
    client.on("offline", onClose);
    client.on("error", onClose);

    return () => {
      client.off("connect", onConnect);
      client.off("close", onClose);
      client.off("offline", onClose);
      client.off("error", onClose);
      // ❌ NO client.end() (en dev/StrictMode te rompe)
    };
  }, []);

  // Joystick (simple)
  useEffect(() => {
    if (!zoneRef.current) return;

    const joystick = nipplejs.create({
      zone: zoneRef.current,
      mode: "static",
      position: { left: "50%", top: "50%" },
      size: 190,
      restOpacity: 0.95,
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

    return () => joystick.destroy();
  }, []);

  // Persistencia del stream URL
  useEffect(() => {
    localStorage.setItem("car_stream_url", streamUrl);
  }, [streamUrl]);

  function openModal() {
    setDraftUrl(streamUrl);
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
  }

  function applyStreamUrl() {
    const trimmed = (draftUrl || "").trim();
    if (!trimmed) return;
    setStreamUrl(trimmed);
    setIsModalOpen(false);
  }

  function resetStreamUrl() {
    setStreamUrl(DEFAULT_STREAM_URL);
    setDraftUrl(DEFAULT_STREAM_URL);
    localStorage.setItem("car_stream_url", DEFAULT_STREAM_URL);
  }

  return (
    <div className="container">
      <div className="screen">
        <header className="topbar">
          <div className="brand">
            <h1 className="title">ESP32 Remote Car</h1>

            <div className="status">
              <span className={`dot ${isConnected ? "ok" : "bad"}`} />
              <span className="statusText">
                MQTT: {isConnected ? "Conectado" : "Desconectado"}
              </span>
            </div>
          </div>

          <div className="actions">
            <button className="btn btnGhost" onClick={openModal} type="button">
              Cambiar transmisión
            </button>

            <button className="btn btnGhost" onClick={() => send("stop")} type="button">
              Stop
            </button>
          </div>
        </header>

        <div className="grid">
          <section className="panel">
            <div className="panelHeader">
              <h2 className="panelTitle">Cámara</h2>
              <p className="panelSub">
                Si el video no carga, cambia el link en “Cambiar transmisión”.
              </p>
            </div>

            <div className="videoCard">
              <div className="videoFrame">
                <iframe
                  key={streamUrl}
                  src={streamUrl}
                  title="Car Camera (WebRTC)"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panelHeader">
              <h2 className="panelTitle">Control</h2>
              <p className="panelSub">Mantén presionado y arrastra para mover el carrito.</p>
            </div>

            <div className="joystickContainer">
              <div ref={zoneRef} className="joystickZone" />
            </div>

            <p className="hint">
              Tip: suelta el joystick para enviar <b>stop</b>.
            </p>
          </section>
        </div>
      </div>

      {isModalOpen ? (
        <div className="modalOverlay" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="modalHeader">
              <h3 className="modalTitle">Link de transmisión</h3>
              <button className="iconBtn" onClick={closeModal} type="button" aria-label="Cerrar">
                ✕
              </button>
            </div>

            <div className="modalBody">
              <label className="label" htmlFor="streamUrl">
                Pega aquí tu link (VDO.Ninja / WebRTC / lo que uses)
              </label>

              <input
                id="streamUrl"
                className="input"
                value={draftUrl}
                onChange={(e) => setDraftUrl(e.target.value)}
                placeholder="https://..."
                autoFocus
              />

              <div className="smallNote">
                Para VDO.Ninja, normalmente conviene <b>&autoplay=1</b> y <b>&muted=1</b>.
              </div>
            </div>

            <div className="modalFooter">
              <button className="btn btnGhost" onClick={resetStreamUrl} type="button">
                Reset
              </button>

              <div className="spacer" />

              <button className="btn btnGhost" onClick={closeModal} type="button">
                Cancelar
              </button>

              <button className="btn btnPrimary" onClick={applyStreamUrl} type="button">
                Guardar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}