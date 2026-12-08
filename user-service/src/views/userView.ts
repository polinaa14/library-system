import { UserDoc } from '../models/userRepository';

// Представление (V): DTO без passwordHash
export interface UserDto {
  id: string;
  email: string;
  fullName: string;
  role: string;
  createdAt: string;
}

export function toUserDto(u: UserDoc): UserDto {
  return {
    id: u._id!.toHexString(),
    email: u.email,
    fullName: u.fullName,
    role: u.role,
    createdAt: u.createdAt.toISOString(),
  };
}
