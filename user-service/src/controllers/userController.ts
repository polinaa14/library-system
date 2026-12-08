import { HttpError, wrap } from '../http';
import { UserRepository } from '../models/userRepository';
import { toUserDto } from '../views/userView';

export function userController(repo: UserRepository) {
  return {
    list: wrap(async (_req, res) => {
      res.json((await repo.list()).map(toUserDto));
    }),
    get: wrap(async (req, res) => {
      const user = await repo.findById(req.params.id);
      if (!user) throw new HttpError(404, 'Пользователь не найден');
      res.json(toUserDto(user));
    }),
  };
}
