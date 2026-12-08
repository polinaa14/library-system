import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { HttpError, wrap } from '../http';
import { UserDoc, UserRepository } from '../models/userRepository';
import { toUserDto } from '../views/userView';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function authController(repo: UserRepository, secret: string) {
  // JWT HS256, срок жизни 8 часов; sub = id пользователя
  const sign = (u: UserDoc): string =>
    jwt.sign({ role: u.role }, secret, { algorithm: 'HS256', expiresIn: '8h', subject: u._id!.toHexString() });

  return {
    register: wrap(async (req, res) => {
      const { email, password, fullName } = req.body ?? {};
      if (typeof email !== 'string' || !EMAIL_RE.test(email)) throw new HttpError(400, 'Некорректный email');
      if (typeof password !== 'string' || password.length < 6)
        throw new HttpError(400, 'Пароль должен быть не короче 6 символов');
      if (typeof fullName !== 'string' || !fullName.trim()) throw new HttpError(400, 'Укажите ФИО');
      const passwordHash = await bcrypt.hash(password, 10);
      try {
        // Самостоятельная регистрация создаёт только читателей
        const user = await repo.create({
          email: email.toLowerCase().trim(),
          passwordHash,
          fullName: fullName.trim(),
          role: 'READER',
          createdAt: new Date(),
        });
        res.status(201).json({ token: sign(user), user: toUserDto(user) });
      } catch (e) {
        if ((e as { code?: number }).code === 11000) throw new HttpError(409, 'Пользователь с таким email уже существует');
        throw e;
      }
    }),

    login: wrap(async (req, res) => {
      const { email, password } = req.body ?? {};
      if (typeof email !== 'string' || typeof password !== 'string') throw new HttpError(400, 'Укажите email и пароль');
      const user = await repo.findByEmail(email.toLowerCase().trim());
      const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
      if (!user || !ok) throw new HttpError(401, 'Неверный email или пароль');
      res.json({ token: sign(user), user: toUserDto(user) });
    }),
  };
}
