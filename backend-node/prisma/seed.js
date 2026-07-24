const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding candidate database...');

  // Ensure Kwankwaso or NNPP candidate is removed if present
  await prisma.candidate.deleteMany({
    where: {
      OR: [
        { name: { contains: 'Kwankwaso', mode: 'insensitive' } },
        { party: { contains: 'NNPP', mode: 'insensitive' } }
      ]
    }
  });

  const candidates = [
    {
      name: 'Bola Ahmed Tinubu',
      party: 'APC (All Progressives Congress)',
      logoUrl: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=150&auto=format&fit=crop&q=80',
      voteCount: 120
    },
    {
      name: 'Peter Obi',
      party: 'NDC (National Democratic Congress)',
      logoUrl: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=150&auto=format&fit=crop&q=80',
      voteCount: 0
    },
    {
      name: 'Atiku Abubakar',
      party: 'PDP (Peoples Democratic Party)',
      logoUrl: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=150&auto=format&fit=crop&q=80',
      voteCount: 210
    }
  ];

  for (const cand of candidates) {
    await prisma.candidate.upsert({
      where: { party: cand.party },
      update: {},
      create: cand
    });
  }

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
