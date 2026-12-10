import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

import dotenv from 'dotenv';

// `npm run seed` has to work on a fresh clone with no .env, so it takes the same
// local SQLite fallback as the dev server before the client is created.
dotenv.config();
if (!process.env.DATABASE_URL && process.env.NODE_ENV !== 'production') {
  process.env.DATABASE_URL = 'file:./dev.db';
}

const prisma = new PrismaClient();

const Role = {
  ADMIN: 'ADMIN',
  CUSTOMER: 'CUSTOMER',
};

async function main() {
  console.log('🌱 Starting database seed...');

  // 1. Clean existing records
  await prisma.review.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  // 2. Create Users
  const adminPasswordHash = await bcrypt.hash('Admin123!', 10);
  const customerPasswordHash = await bcrypt.hash('Customer123!', 10);

  const admin = await prisma.user.create({
    data: {
      name: 'Admin User',
      email: 'admin@ecommerce.com',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });

  const customer = await prisma.user.create({
    data: {
      name: 'Alex Johnson',
      email: 'customer@ecommerce.com',
      passwordHash: customerPasswordHash,
      role: Role.CUSTOMER,
    },
  });

  console.log('✅ Created Admin:', admin.email);
  console.log('✅ Created Customer:', customer.email);

  // 3. Create Categories
  const categoriesData = [
    { name: 'Electronics', slug: 'electronics', description: 'Gadgets, devices, and cutting-edge tech accessories.' },
    { name: 'Fashion & Apparel', slug: 'fashion', description: 'Trendy apparel, footwear, and style statement pieces.' },
    { name: 'Home & Living', slug: 'home-living', description: 'Modern furniture, kitchenware, and cozy home decor.' },
    { name: 'Books & Stationery', slug: 'books-stationery', description: 'Bestselling novels, journals, and educational resources.' },
    { name: 'Sports & Fitness', slug: 'sports-fitness', description: 'Outdoor gear, fitness equipment, and activewear.' },
  ];

  const categoriesMap = new Map<string, string>();

  for (const catData of categoriesData) {
    const cat = await prisma.category.create({ data: catData });
    categoriesMap.set(cat.slug, cat.id);
  }

  console.log(`✅ Created ${categoriesMap.size} Categories.`);

  // 4. Create Products
  const productsData = [
    // Electronics
    {
      name: 'Pro Noise-Canceling Wireless Headphones',
      slug: 'pro-noise-canceling-wireless-headphones',
      description: 'Experience studio-grade audio quality with adaptive active noise cancellation, 40-hour battery life, and ergonomic memory foam ear cushions.',
      price: 249.99,
      stock: 45,
      imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'electronics',
    },
    {
      name: 'Ultra-Slim 4K OLED Smart Monitor',
      slug: 'ultra-slim-4k-oled-smart-monitor',
      description: '32-inch 4K OLED HDR display featuring 144Hz refresh rate, USB-C 90W power delivery, and ultra-narrow bezels for productivity and gaming.',
      price: 799.00,
      stock: 12,
      imageUrl: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'electronics',
    },
    {
      name: 'Mechanical Ergonomic RGB Keyboard',
      slug: 'mechanical-ergonomic-rgb-keyboard',
      description: 'Custom hot-swappable tactile switches, PBT double-shot keycaps, Bluetooth 5.2 connectivity, and customizable per-key RGB backlighting.',
      price: 129.50,
      stock: 30,
      imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'electronics',
    },
    {
      name: 'Precision Wireless Trackball Mouse',
      slug: 'precision-wireless-trackball-mouse',
      description: 'Reduces wrist strain by 20% with sculpted thumb control, multi-device pairing, and fast recharge via USB-C.',
      price: 69.99,
      stock: 25,
      imageUrl: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'electronics',
    },

    // Fashion
    {
      name: 'Classic Minimalist Leather Watch',
      slug: 'classic-minimalist-leather-watch',
      description: 'Timeless quartz movement wristwatch featuring a genuine Italian leather strap, sapphire crystal glass, and 50m water resistance.',
      price: 189.00,
      stock: 20,
      imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'fashion',
    },
    {
      name: 'Organic Cotton Crewneck Sweatshirt',
      slug: 'organic-cotton-crewneck-sweatshirt',
      description: 'Premium heavyweight French terry cotton crafted for extreme comfort, durable double-stitched seams, and a relaxed unisex fit.',
      price: 58.00,
      stock: 60,
      imageUrl: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'fashion',
    },
    {
      name: 'Water-Resistant City Commuter Backpack',
      slug: 'water-resistant-city-commuter-backpack',
      description: 'Sleek 25L daypack with padded 16" laptop sleeve, anti-theft hidden pocket, and luggage pass-through strap.',
      price: 89.95,
      stock: 18,
      imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'fashion',
    },

    // Home & Living
    {
      name: 'Precision Barista Espresso Machine',
      slug: 'precision-barista-espresso-machine',
      description: '19-bar Italian pump pressure, integrated conical burr grinder, precise PID temperature control, and micro-foam steam wand.',
      price: 549.99,
      stock: 8,
      imageUrl: 'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'home-living',
    },
    {
      name: 'Smart Ceramic Air Purifier & Humidifier',
      slug: 'smart-ceramic-air-purifier-humidifier',
      description: 'True HEPA H13 filtration capturing 99.97% of airborne particles with whisper-quiet night mode and companion app monitoring.',
      price: 199.99,
      stock: 15,
      imageUrl: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'home-living',
    },
    {
      name: 'Hand-Poured Soy Wax Aroma Candle',
      slug: 'hand-poured-soy-wax-aroma-candle',
      description: 'Infused with natural essential oils of cedarwood, amber, and lavender. 60-hour burn time with a crackling wooden wick.',
      price: 28.50,
      stock: 100,
      imageUrl: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'home-living',
    },

    // Books & Stationery
    {
      name: 'Clean Code & Architecture Engineering Handbook',
      slug: 'clean-code-architecture-engineering-handbook',
      description: 'A comprehensive guide to software design principles, refactoring legacy systems, and maintaining scalable enterprise applications.',
      price: 49.99,
      stock: 50,
      imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'books-stationery',
    },
    {
      name: 'Hardcover Dotted Executive Journal',
      slug: 'hardcover-dotted-executive-journal',
      description: '160gsm bleed-proof bamboo paper, lay-flat binding, inner pocket, and dual ribbon bookmarks for ultimate productivity planning.',
      price: 24.00,
      stock: 75,
      imageUrl: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'books-stationery',
    },

    // Sports & Fitness
    {
      name: 'Pro Non-Slip Eco Yoga Mat',
      slug: 'pro-non-slip-eco-yoga-mat',
      description: '6mm high-density natural tree rubber providing superior cushioning, alignment guide lines, and antimicrobial surface.',
      price: 64.99,
      stock: 35,
      imageUrl: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'sports-fitness',
    },
    {
      name: 'Adjustable Quick-Select Dumbbell Set',
      slug: 'adjustable-quick-select-dumbbell-set',
      description: 'Space-saving weight range from 5 to 52.5 lbs per dumbbell with smooth dial adjustment system and heavy-duty steel plates.',
      price: 329.00,
      stock: 10,
      imageUrl: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'sports-fitness',
    },
    {
      name: 'Insulated Stainless Steel Sports Bottle (32oz)',
      slug: 'insulated-stainless-steel-sports-bottle-32oz',
      description: 'Double-wall vacuum insulation keeping drinks icy cold for 24 hours or piping hot for 12 hours. BPA-free leakproof straw lid.',
      price: 34.95,
      stock: 80,
      imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80',
      categorySlug: 'sports-fitness',
    },
  ];

  const createdProducts = [];
  for (const p of productsData) {
    const categoryId = categoriesMap.get(p.categorySlug)!;
    const product = await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        description: p.description,
        price: p.price,
        stock: p.stock,
        imageUrl: p.imageUrl,
        categoryId,
      },
    });
    createdProducts.push(product);
  }

  console.log(`✅ Created ${createdProducts.length} Products.`);

  // 5. Create Reviews
  const reviewsData = [
    {
      productId: createdProducts[0].id,
      userId: customer.id,
      rating: 5,
      comment: 'Absolutely spectacular sound quality! The noise cancellation completely blocks out plane and office background noise.',
    },
    {
      productId: createdProducts[1].id,
      userId: customer.id,
      rating: 5,
      comment: 'Colors pop effortlessly and the 144Hz refresh rate is smooth as silk for video editing and gaming.',
    },
    {
      productId: createdProducts[4].id,
      userId: customer.id,
      rating: 4,
      comment: 'Very stylish and well-made watch. Strap is comfortable right out of the box.',
    },
  ];

  for (const rev of reviewsData) {
    await prisma.review.create({ data: rev });
  }

  console.log(`✅ Created ${reviewsData.length} Reviews.`);
  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
