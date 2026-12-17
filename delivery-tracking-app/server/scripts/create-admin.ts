import { AuthService } from '../src/services/auth.service';
import { prisma } from '../src/config/database';

// Creates the first administrator. Public signup only makes customers and
// drivers, so a fresh database is bootstrapped from here:
//   npm run create-admin -- admin@example.com password123 "Admin Name"
async function main() {
  const [email, password, name] = process.argv.slice(2);

  if (!email || !password || !name) {
    console.error('Usage: npm run create-admin -- <email> <password> "<name>"');
    process.exitCode = 1;
    return;
  }

  const result = await AuthService.register(
    { email, password, name, role: 'ADMIN' },
    { allowAdminRole: true }
  );

  console.log(`Administrator ready: ${result.user.email}`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
