import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { signToken } from '../utils/token.js';
import { validateLogin, validateProfileUpdate, validateRegister } from '../utils/validators.js';

const sessionResponse = (user) => ({ token: signToken(user._id), user: user.toPublicJSON() });

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, password } = validateRegister(req.body);

  if (await User.exists({ email })) {
    throw ApiError.conflict('Ya existe una cuenta registrada con ese correo.');
  }

  const user = await User.create({ name, email, password });
  res.status(201).json(sessionResponse(user));
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = validateLogin(req.body);

  const user = await User.findOne({ email }).select('+password');
  // Mismo mensaje en ambos casos para no revelar qué correos existen.
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Correo o contraseña incorrectos.');
  }

  res.json(sessionResponse(user));
}

// GET /api/auth/me
export async function getMe(req, res) {
  res.json({ user: req.user.toPublicJSON() });
}

// PUT /api/auth/me
export async function updateMe(req, res) {
  const { name } = validateProfileUpdate(req.body);
  req.user.name = name;
  await req.user.save();
  res.json({ user: req.user.toPublicJSON() });
}
