// Punto de entrada: conecta a MongoDB y arranca el servidor HTTP.
import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';

try {
  await connectDB();
  app.listen(env.port, () => {
    console.log(`[OK] SmartExpense API escuchando en http://localhost:${env.port}`);
    if (!env.geminiApiKey) {
      console.warn('[INFO] GEMINI_API_KEY no configurada: se usarán reglas locales para clasificar gastos.');
    }
  });
} catch (err) {
  console.error('[ERROR] No se pudo conectar a MongoDB:', err.message);
  console.error('   Revisa MONGODB_URI en backend/.env y que tu IP esté permitida en Atlas.');
  process.exit(1);
}
