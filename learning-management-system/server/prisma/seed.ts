import { PrismaClient } from '@prisma/client';
import { Role } from '../src/domain/enums';
import { toJsonColumn } from '../src/domain/json';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('[Seed] Starting database seed...');

  // Clean existing data
  await prisma.quizAttempt.deleteMany();
  await prisma.question.deleteMany();
  await prisma.quiz.deleteMany();
  await prisma.submission.deleteMany();
  await prisma.assignment.deleteMany();
  await prisma.lessonProgress.deleteMany();
  await prisma.courseProgress.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.course.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const defaultPasswordHash = await bcrypt.hash('password123', 10);

  // 1. Create Users
  const admin = await prisma.user.create({
    data: {
      name: 'System Admin',
      email: 'admin@lms.com',
      passwordHash: defaultPasswordHash,
      role: Role.ADMIN,
    },
  });

  const instructor = await prisma.user.create({
    data: {
      name: 'Dr. Sarah Jenkins',
      email: 'instructor@lms.com',
      passwordHash: defaultPasswordHash,
      role: Role.INSTRUCTOR,
    },
  });

  const student1 = await prisma.user.create({
    data: {
      name: 'Alex Johnson',
      email: 'student@lms.com',
      passwordHash: defaultPasswordHash,
      role: Role.STUDENT,
    },
  });

  const student2 = await prisma.user.create({
    data: {
      name: 'Emily Davis',
      email: 'student2@lms.com',
      passwordHash: defaultPasswordHash,
      role: Role.STUDENT,
    },
  });

  console.log(`[Seed] Created users: Admin (${admin.email}), Instructor (${instructor.email}), Students (${student1.email}, ${student2.email})`);

  // 2. Create Categories
  const catProg = await prisma.category.create({
    data: {
      name: 'Programming Fundamentals',
      slug: 'programming-fundamentals',
      description: 'Core concepts, data structures, and foundational algorithm principles.',
    },
  });

  const catBackend = await prisma.category.create({
    data: {
      name: 'Backend Development',
      slug: 'backend-development',
      description: 'Server-side application architecture, REST APIs, databases, and microservices.',
    },
  });

  const catFrontend = await prisma.category.create({
    data: {
      name: 'Frontend Engineering',
      slug: 'frontend-engineering',
      description: 'Modern web UI development with React, TypeScript, and responsive design systems.',
    },
  });

  const catDatabase = await prisma.category.create({
    data: {
      name: 'Database Architecture',
      slug: 'database-architecture',
      description: 'Relational data modeling, SQL query optimization, indexes, and ORM abstractions.',
    },
  });

  const catAI = await prisma.category.create({
    data: {
      name: 'AI & Data Science',
      slug: 'ai-and-data-science',
      description: 'Machine learning fundamentals, deep learning, and agentic workflows.',
    },
  });

  console.log('[Seed] Created 5 course categories.');

  // 3. Create Sample Published Course
  const course1 = await prisma.course.create({
    data: {
      title: 'Full-Stack Node.js & React Masterclass',
      description: 'Master modern full-stack web engineering using Node.js, Express, PostgreSQL, Prisma, and React with TypeScript.',
      isPublished: true,
      instructorId: instructor.id,
      categoryId: catBackend.id,
      lessons: {
        create: [
          {
            title: '1. Introduction to Modern Web Architecture',
            content: 'In this lesson, we explore client-server separation, RESTful API principles, HTTP status codes, and environment configuration.',
            order: 1,
          },
          {
            title: '2. Express Application Setup & Middleware Pipeline',
            content: 'Learn how to build Express apps with helmet security, CORS configuration, request body parsing, and custom error middleware.',
            order: 2,
          },
          {
            title: '3. PostgreSQL Database Modeling with Prisma ORM',
            content: 'Understand relational schemas, primary keys, foreign key constraints, one-to-many relationships, and Prisma migrations.',
            order: 3,
          },
          {
            title: '4. Authentication with JWT & Bcrypt Hashing',
            content: 'Implement secure user registration, salted bcrypt password hashing, JWT token issuance, and protected Bearer authorization.',
            order: 4,
          },
        ],
      },
      assignments: {
        create: [
          {
            title: 'Building a Secure Auth Middleware in Express',
            description: 'Implement a middleware function that extracts Bearer token from headers, verifies it using JWT secret, and sets req.user.',
            maxPoints: 100,
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
          },
        ],
      },
      quizzes: {
        create: [
          {
            title: 'Backend Fundamentals Knowledge Check',
            description: 'Evaluate your understanding of HTTP methods, Express middleware, and database ORMs.',
            passingScore: 70,
            questions: {
              create: [
                {
                  questionText: 'Which HTTP status code signifies an Unauthorized authentication failure?',
                  options: toJsonColumn(['200 OK', '400 Bad Request', '401 Unauthorized', '404 Not Found']),
                  correctAnswer: '401 Unauthorized',
                  points: 10,
                },
                {
                  questionText: 'What parameter does an Express error-handling middleware require as its first argument?',
                  options: toJsonColumn(['req', 'res', 'err', 'next']),
                  correctAnswer: 'err',
                  points: 10,
                },
                {
                  questionText: 'Which function in bcrypt is used to hash a plaintext password securely?',
                  options: toJsonColumn(['bcrypt.compare()', 'bcrypt.hash()', 'bcrypt.sign()', 'bcrypt.encrypt()']),
                  correctAnswer: 'bcrypt.hash()',
                  points: 10,
                },
              ],
            },
          },
        ],
      },
    },
    include: {
      lessons: true,
      assignments: true,
      quizzes: true,
    },
  });

  const course2 = await prisma.course.create({
    data: {
      title: 'Advanced TypeScript & Clean Architecture',
      description: 'Level up your software engineering skills with generic types, design patterns, repository patterns, and SOLID principles.',
      isPublished: true,
      instructorId: instructor.id,
      categoryId: catProg.id,
      lessons: {
        create: [
          {
            title: '1. TypeScript Generics & Type Constraints',
            content: 'Learn how to write highly reusable, type-safe functions, classes, and repository abstractions in TypeScript.',
            order: 1,
          },
          {
            title: '2. Layered Architecture: Repositories & Services',
            content: 'Isolate business logic from database clients using domain services and data access repositories.',
            order: 2,
          },
        ],
      },
    },
  });

  console.log(`[Seed] Created courses: "${course1.title}" and "${course2.title}".`);

  // 4. Enroll Student in Course 1
  await prisma.enrollment.create({
    data: {
      studentId: student1.id,
      courseId: course1.id,
    },
  });

  // Mark Lesson 1 as completed for student1
  await prisma.lessonProgress.create({
    data: {
      studentId: student1.id,
      lessonId: course1.lessons[0]!.id,
      isCompleted: true,
    },
  });

  await prisma.courseProgress.create({
    data: {
      studentId: student1.id,
      courseId: course1.id,
      percentComplete: 25.0,
      isCompleted: false,
    },
  });

  console.log(`[Seed] Enrolled ${student1.email} in "${course1.title}" with 25% initial progress.`);
  console.log('[Seed] Database seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('[Seed Error]', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
