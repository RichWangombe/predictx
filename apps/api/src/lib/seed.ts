import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Seed markets
  const markets = [
    { 
      slug: 'btc-above-84k-today', 
      title: 'Will BTC close above $84,000 today?', 
      description: 'Predict if Bitcoin will close above $84,000 by midnight UTC today.',
      status: 'OPEN' 
    },
    { 
      slug: 'eth-etf-approved-nov', 
      title: 'Will an ETH ETF be approved in November?',
      description: 'Will the SEC approve a spot Ethereum ETF in November 2023?',
      status: 'OPEN' 
    },
    { 
      slug: 'bnb-above-700-friday', 
      title: 'Will BNB be above $700 by Friday?',
      description: 'Predict if BNB will trade above $700 by Friday at 23:59 UTC.',
      status: 'OPEN' 
    },
  ];

  for (const market of markets) {
    await prisma.market.upsert({
      where: { slug: market.slug },
      update: {},
      create: market,
    });
  }

  console.log('✅ Database seeded successfully');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
