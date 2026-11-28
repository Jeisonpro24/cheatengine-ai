
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import OpenAI from "openai";
import "dotenv/config";
import path from "node:path";

const app = express();
const PORT = process.env.PORT || 3000;

app.set("trust proxy", 1);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));

app.use(
  "/api/",
  rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false
  })
);

app.use(express.static(path.join(process.cwd(), "public")));

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

app.get("/api/status", (req, res) => {
  res.json({
    name: "CHEATENGINE AI",
    online: true,
    aiConfigured: Boolean(openai),
    payments: false
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!openai) {
      return res.status(503).json({
        error: "La IA todavía no está configurada."
      });
    }

    const messages = req.body.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Envía un mensaje válido."
      });
    }

    const history = messages.slice(-12).map((item) => {
      if (
        !["user", "assistant"].includes(item.role) ||
        typeof item.content !== "string"
      ) {
        throw new Error("Mensaje no válido.");
      }

      return {
        role: item.role,
        content: item.content.slice(0, 4000)
      };
    });

    const response = await openai.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-6.2-astra",
      instructions: `
Eres CHEATENGINE AI, un asistente gamer y de programación.
Responde en el idioma del usuario.
Ayuda con programación, videojuegos, desarrollo y creación
de mods permitidos en proyectos propios o autorizados.
No ayudes a vulnerar cuentas, atacar sistemas, evadir
sistemas anti-trampas ni perjudicar a otros jugadores.
Explica tus respuestas de forma clara y útil.
`,
      input: history
    });

    res.json({
      answer: response.output_text || "No pude generar una respuesta."
    });
  } catch (error) {
    console.error("Error en el chat:", error.message);

    res.status(500).json({
      error: "Hubo un problema al responder. Inténtalo de nuevo."
    });
  }
});

app.use((req, res) => {
  res.status(404).send("Página no encontrada");
});
  res.sendFile(path.join(process.cwd(), "public", "index.html"), (err) => {
    if (err) {
      res.status(200).send(
        "CHEATENGINE AI: servidor funcionando. Página en construcción."
      );
    }
  });
});

app.listen(PORT, () => {
  console.log(`CHEATENGINE AI funcionando en el puerto ${PORT}`);
});
