/**
 * ==============================================================================
 * TEST MODE DATABASE RESET SCRIPT
 * ==============================================================================
 * 
 * HOW TO RUN THIS FILE:
 * 
 * Option 1 (Directly with Node):
 *   1. Open terminal inside 'backend-node' directory
 *   2. Run: node reset-db.js
 * 
 * Option 2 (Using NPM Script):
 *   1. Open terminal inside 'backend-node' directory
 *   2. Run: npm run db:reset
 * 
 * Option 3 (Via HTTP API Endpoint while server is running):
 *   Send a POST request to: http://localhost:5000/api/test/reset-data
 * 
 * WHAT THIS SCRIPT DOES:
 * - Deletes all Vote records from the database
 * - Deletes all Voter registration records from the database
 * - Resets Candidate vote counts to 0
 * - Leaves table schemas and candidate entries intact so you can immediately re-test!
 * ==============================================================================
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function resetDatabase() {
  console.log('🔄 Starting Test Mode Database Data Reset...');

  try {
    // 1. Delete all votes (depends on Voter and Candidate)
    const deletedVotes = await prisma.vote.deleteMany({});
    console.log(`✅ Cleared ${deletedVotes.count} Vote records.`);

    // 2. Delete all voters
    const deletedVoters = await prisma.voter.deleteMany({});
    console.log(`✅ Cleared ${deletedVoters.count} Voter records.`);

    // 3. Reset Candidate vote counts to 0
    const resetCandidates = await prisma.candidate.updateMany({
      data: { voteCount: 0 }
    });
    console.log(`✅ Reset vote count to 0 for ${resetCandidates.count} Candidates.`);

    console.log('🎉 Database reset complete! All data cleared, tables preserved.');
  } catch (error) {
    console.error('❌ Database reset failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Execute if run directly from command line
if (require.main === module) {
  resetDatabase();
}

module.exports = { resetDatabase };
