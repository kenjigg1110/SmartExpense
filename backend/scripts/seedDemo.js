// ============================================================
//  DATOS DE DEMOSTRACIÓN
//  Crea (o reinicia) un usuario de demostración con movimientos de ejemplo.
//  Solo afecta a la cuenta demo@smartexpense.dev; no toca otros usuarios.
//
//  Uso:  npm run seed:demo
//  Login: demo@smartexpense.dev  /  Demo1234
// ============================================================
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Transaction } from '../models/Transaction.js';
import { startOfMonthUTC } from '../utils/dates.js';

const DEMO_EMAIL = 'demo@smartexpense.dev';
const DEMO_PASSWORD = 'Demo1234';

// [mesesAtrás, día, tipo, categoría, descripción, monto]
const DEMO_ROWS = [
  [0, 1, 'ingreso', 'Salario', 'Pago quincenal', 9500],
  [0, 15, 'ingreso', 'Salario', 'Pago quincenal', 9500],
  [0, 10, 'ingreso', 'Freelance', 'Diseño de logotipo', 1800],
  [0, 2, 'gasto', 'Servicios', 'Renta del departamento', 6500],
  [0, 3, 'gasto', 'Alimentación', 'Despensa en Walmart', 1450.5],
  [0, 5, 'gasto', 'Alimentación', 'Comida en McDonald’s', 189],
  [0, 6, 'gasto', 'Transporte', 'Viajes en Uber', 320],
  [0, 8, 'gasto', 'Entretenimiento', 'Suscripción Netflix', 299],
  [0, 9, 'gasto', 'Entretenimiento', 'Cine con amigos', 260],
  [0, 11, 'gasto', 'Servicios', 'Internet Totalplay', 549],
  [0, 12, 'gasto', 'Educación', 'Curso en Udemy', 229],
  [0, 13, 'gasto', 'Alimentación', 'Café en Starbucks', 95],
  [0, 14, 'gasto', 'Compras', 'Tenis en Liverpool', 1299],
  [0, 16, 'gasto', 'Salud', 'Farmacia', 340],
  [0, 18, 'gasto', 'Alimentación', 'Pedido Uber Eats', 275],
  [1, 1, 'ingreso', 'Salario', 'Pago quincenal', 9500],
  [1, 15, 'ingreso', 'Salario', 'Pago quincenal', 9500],
  [1, 2, 'gasto', 'Servicios', 'Renta del departamento', 6500],
  [1, 4, 'gasto', 'Alimentación', 'Despensa en Soriana', 1620],
  [1, 7, 'gasto', 'Transporte', 'Gasolina', 800],
  [1, 12, 'gasto', 'Entretenimiento', 'Concierto', 1150],
  [1, 20, 'gasto', 'Compras', 'Compra en Amazon', 890],
  [1, 22, 'gasto', 'Alimentación', 'Cena en restaurante', 620],
  [2, 1, 'ingreso', 'Salario', 'Pago quincenal', 9500],
  [2, 15, 'ingreso', 'Salario', 'Pago quincenal', 9500],
  [2, 2, 'gasto', 'Servicios', 'Renta del departamento', 6500],
  [2, 5, 'gasto', 'Alimentación', 'Despensa en Walmart', 1380],
  [2, 9, 'gasto', 'Salud', 'Consulta médica', 600],
  [2, 18, 'gasto', 'Educación', 'Libros de la universidad', 750],
];

async function seed() {
  await connectDB();

  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    user = await User.create({ name: 'Usuario Demo', email: DEMO_EMAIL, password: DEMO_PASSWORD });
  }
  await Transaction.deleteMany({ user: user._id });

  const now = new Date();
  const today = now.getUTCDate();
  const docs = DEMO_ROWS
    // En el mes actual no se crean movimientos con fecha futura.
    .filter(([monthsAgo, day]) => monthsAgo > 0 || day <= today)
    .map(([monthsAgo, day, type, category, description, amount]) => ({
      user: user._id,
      type,
      category,
      description: `${description} (demo)`,
      amount,
      date: new Date(startOfMonthUTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo).getTime() + (day - 1) * 86400000),
    }));

  await Transaction.insertMany(docs);
  console.log(`[OK] Datos de demostración listos: ${docs.length} movimientos.`);
  console.log(`   Inicia sesión con ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

seed()
  .catch((err) => {
    console.error('[ERROR] Error al crear datos demo:', err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
