import { prisma } from '../config/prisma';
import { UpdateProfileInput } from '../validation/profile.validation';
import { httpError, rethrowPrisma } from '../utils/errors';

const profileSelect = {
  id: true,
  email: true,
  name: true,
  university: true,
  major: true,
  yearOfStudy: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
};

export async function getProfile(userId: string) {
  const profile = await prisma.user.findUnique({ where: { id: userId }, select: profileSelect });
  if (!profile) throw httpError(404, 'User profile not found');
  return profile;
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  try {
    return await prisma.user.update({ where: { id: userId }, data: input, select: profileSelect });
  } catch (error) {
    return rethrowPrisma(error);
  }
}

export async function deleteAccount(userId: string) {
  const deleted = await prisma.user.deleteMany({ where: { id: userId } });
  if (deleted.count === 0) throw httpError(404, 'User profile not found');
  return { success: true, message: 'Account deleted successfully' };
}
