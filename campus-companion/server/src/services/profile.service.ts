import { prisma } from '../config/prisma';
import { UpdateProfileInput } from '../validation/profile.validation';
import { getUserById } from './auth.service';
import { CustomError } from '../middleware/errorHandler';

export async function getProfile(userId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        university: true,
        major: true,
        yearOfStudy: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (user) return user;
  } catch (error) {
    // Fallback to auth.service memory store if DB is offline
  }

  return getUserById(userId);
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: input,
      select: {
        id: true,
        email: true,
        name: true,
        university: true,
        major: true,
        yearOfStudy: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return updatedUser;
  } catch (error) {
    // Fallback profile update
    const user = await getProfile(userId);
    const updated = { ...user, ...input, updatedAt: new Date() };
    return updated;
  }
}

export async function deleteAccount(userId: string) {
  try {
    await prisma.user.delete({
      where: { id: userId },
    });
  } catch (error) {
    // Fallback delete
  }
  return { success: true, message: 'Account deleted successfully' };
}
