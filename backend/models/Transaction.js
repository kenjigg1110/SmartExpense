import mongoose from 'mongoose';
import { TRANSACTION_TYPES, isValidCategory } from '../constants/categories.js';

const transactionSchema = new mongoose.Schema(
  {
    // Dueño del movimiento. Todas las consultas filtran por este campo.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    description: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    // Cantidad en pesos mexicanos (MXN), siempre positiva. El "tipo" indica si suma o resta.
    amount: { type: Number, required: true, min: 0.01 },
    type: { type: String, enum: TRANSACTION_TYPES, required: true },
    category: {
      type: String,
      required: true,
      validate: {
        validator(value) {
          return isValidCategory(this.type, value);
        },
        message: 'La categoría no corresponde al tipo de movimiento.',
      },
    },
    // Medianoche UTC del día del movimiento (ver utils/dates.js).
    date: { type: Date, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.date = ret.date.toISOString().slice(0, 10);
        delete ret._id;
        delete ret.__v;
        delete ret.user;
        return ret;
      },
    },
  }
);

// Índice para las consultas más comunes: movimientos de un usuario ordenados por fecha.
transactionSchema.index({ user: 1, date: -1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);
