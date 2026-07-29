const express = require('express');
const cors = require('cors');
const dns = require('dns');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

// Enforce IPv4 DNS resolution first to prevent Node.js 18+ fetch network timeouts
dns.setDefaultResultOrder('ipv4first');

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// HTTP Request Logging Middleware for Live Terminal Monitoring
app.use((req, res, next) => {
  const start = Date.now();
  const timeStr = new Date().toLocaleTimeString();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[HTTP ${req.method}] ${req.originalUrl || req.url} -> Status ${res.statusCode} (${duration}ms) [${timeStr}]`);
  });
  
  next();
});

// 1. Health Check Endpoints (/health, /api/health, /healthz)
const healthHandler = async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      db: 'connected',
      service: 'Nigeria SecureVote Node Ingestion Engine',
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      db: 'disconnected',
      error: error.message,
      service: 'Nigeria SecureVote Node Ingestion Engine',
      timestamp: new Date().toISOString()
    });
  }
};

app.get('/health', healthHandler);
app.get('/healthz', healthHandler);
app.get('/api/health', healthHandler);

// 2. GET /api/candidates & State-Filtered Election Audit Metrics
app.get('/api/candidates', async (req, res) => {
  try {
    const { state } = req.query;
    const isStateFiltered = state && state !== 'All Nigeria';

    const candidates = await prisma.candidate.findMany({
      orderBy: { voteCount: 'desc' }
    });

    // Aggregate votes cast strictly from the Vote database table
    const voteWhere = isStateFiltered ? { state: state } : {};  
    const stateVoteCounts = await prisma.vote.groupBy({
      by: ['candidateId'],
      where: voteWhere,
      _count: true
    });

    const countMap = {};
    let totalVotes = 0;
    stateVoteCounts.forEach(item => {
      countMap[item.candidateId] = item._count;
      totalVotes += item._count;
    });

    const candidatesWithMeta = candidates.map(c => {
      const realVotes = countMap[c.id] || 0;
      const isPeterObi = c.name && c.name.toLowerCase().includes('peter obi');
      return {
        ...c,
        party: isPeterObi ? 'NDC (National Democratic Congress)' : c.party,
        votes: realVotes,
        voteCount: realVotes,
        percentage: totalVotes > 0 ? Number(((realVotes / totalVotes) * 100).toFixed(1)) : 0.0
      };
    });

    candidatesWithMeta.sort((a, b) => b.votes - a.votes);

    // Count voters and votes cast (state-specific or national)
    const voterWhere = isStateFiltered ? { state: state } : {};

    const totalVotersCount = await prisma.voter.count({ where: voterWhere });
    const totalVotesCastCount = await prisma.vote.count({ where: voteWhere });
    
    // Recent vote receipts
    const recentVotesRaw = await prisma.vote.findMany({
      where: voteWhere,
      take: 10,
      orderBy: { votedAt: 'desc' },
      include: {
        candidate: true,
        voter: true
      }
    });

    const recentReceipts = recentVotesRaw.map(v => ({
      id: v.id.slice(0, 8),
      fullName: v.voter?.fullName || 'Verified Citizen',
      state: v.state || v.voter?.state || 'Lagos',
      party: v.candidate?.party ? v.candidate.party.split(' ')[0] : 'PARTY',
      photoUrl: v.voter?.photoUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
      time: new Date(v.votedAt).toLocaleTimeString()
    }));

    res.json({
      status: 'LIVE',
      selectedState: state || 'All Nigeria',
      totalAccreditedVoters: totalVotersCount,
      totalVotesCast: totalVotesCastCount,
      turnoutPercentage: totalVotersCount > 0 ? Number(((totalVotesCastCount / totalVotersCount) * 100).toFixed(1)) : 0.0,
      pendingVoters: Math.max(totalVotersCount - totalVotesCastCount, 0),
      candidates: candidatesWithMeta,
      recentReceipts
    });
  } catch (error) {
    console.error('Error fetching candidates/metrics:', error);
    res.status(500).json({ error: 'Failed to fetch election metrics' });
  }
});

// 3. POST /api/voter/fetch-nin (Check NIN Availability in Central Database)
app.post('/api/voter/fetch-nin', async (req, res) => {
  try {
    const { nin } = req.body;
    console.log(`[NIMC Gateway] NIN availability check received for: "${nin}"`);

    if (!nin || nin.length !== 11 || !/^\d+$/.test(nin)) {
      console.warn(`[NIMC Gateway ERROR] Invalid NIN submitted: "${nin}". Must be exactly 11 digits.`);
      return res.status(400).json({ error: 'Please enter a valid 11-digit National Identification Number (NIN).' });
    }

    // Check if NIN is already registered in DB
    const existing = await prisma.voter.findUnique({
      where: { nin }
    });

    if (existing) {
      console.warn(`[NIMC Gateway WARNING] NIN ${nin} is already registered to voter: ${existing.fullName} (${existing.voterCardNo})`);
      return res.status(409).json({
        error: `NIN ${nin} is already registered on an active Voter Card!`,
        voter: existing
      });
    }

    return res.json({
      success: true,
      message: 'NIN is valid and available for registration.'
    });
  } catch (error) {
    console.error(`[NIMC Gateway ERROR] Database error checking NIN:`, error);
    res.status(500).json({ error: 'NIMC Database lookup failed' });
  }
});

// 4. POST /api/voter/register
app.post('/api/voter/register', async (req, res) => {
  try {
    const { nin, fullName, dob, gender, state, photoUrl, email, phoneNumber } = req.body;

    if (!nin || !fullName) {
      return res.status(400).json({ error: 'nin and fullName are required' });
    }

    // Check duplicate NIN
    const existingNIN = await prisma.voter.findUnique({ where: { nin } });
    if (existingNIN) {
      return res.status(409).json({ error: 'NIN is already linked to an active Voter Card.', voter: existingNIN });
    }

    // Generate unique 20-character security token: SEC-XXXX-XXXX-XXXX-XXXX
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const randChunk = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    const token = `SEC-${randChunk()}-${randChunk()}-${randChunk()}-${randChunk()}`;

    // Generate unique VIN
    const randomVIN = 'VIN-' + Math.floor(100000 + Math.random() * 900000);

    const cleanEmail = (email && typeof email === 'string' && email.trim().length > 0) ? email.trim() : null;
    const cleanPhone = (phoneNumber && typeof phoneNumber === 'string' && phoneNumber.trim().length > 0) ? phoneNumber.trim() : null;
    const formattedFullName = fullName
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

    const newVoter = await prisma.voter.create({
      data: {
        nin,
        fullName: formattedFullName,
        dob,
        gender,
        state: state || 'Rivers',
        photoUrl,
        email: cleanEmail,
        phoneNumber: cleanPhone,
        voterCardNo: randomVIN,
        token,
        isApproved: true,
        hasVoted: false
      }
    });

    res.status(201).json({
      success: true,
      message: 'Voter Card created successfully.',
      voter: newVoter,
      token
    });
  } catch (error) {
    console.error('Error registering voter:', error);

    if (error.code === 'P2002') {
      const targetField = error.meta?.target ? error.meta.target.join(', ') : 'field';
      return res.status(409).json({ error: `A voter record with this ${targetField} already exists in the database.` });
    }

    res.status(500).json({ error: 'Voter registration failed' });
  }
});

// 4b. GET /api/voter/all-registered (Background Voter Sync Endpoint for PWA Offline Verification)
app.get('/api/voter/all-registered', async (req, res) => {
  try {
    const voters = await prisma.voter.findMany({
      select: {
        id: true,
        nin: true,
        fullName: true,
        voterCardNo: true,
        phoneNumber: true,
        state: true,
        dob: true,
        gender: true,
        photoUrl: true,
        isApproved: true,
        hasVoted: true
      }
    });
    res.json({ success: true, count: voters.length, voters });
  } catch (error) {
    console.error('Error fetching registered voters for sync:', error);
    res.status(500).json({ error: 'Failed to fetch registered voters' });
  }
});

// 5. POST /api/voter/lookup (Handshake by NIN, VIN, or Phone)
app.post('/api/voter/lookup', async (req, res) => {
  try {
    const { identifier } = req.body;

    if (!identifier) {
      return res.status(400).json({ error: 'NIN, Phone Number, or Voter VIN is required' });
    }

    const cleanInput = identifier.trim();

    // Query DB by NIN, VIN, or Phone
    const voter = await prisma.voter.findFirst({
      where: {
        OR: [
          { nin: cleanInput },
          { voterCardNo: cleanInput },
          { phoneNumber: cleanInput }
        ]
      }
    });

    if (!voter) {
      return res.status(404).json({ error: 'No Voter Card found matching the provided identifier.' });
    }

    res.json({ success: true, voter });
  } catch (error) {
    console.error('Error looking up voter:', error);
    res.status(500).json({ error: 'Voter lookup failed' });
  }
});

// 6. POST /api/voter/approve
app.post('/api/voter/approve', async (req, res) => {
  try {
    const { voterId, nin } = req.body;

    let voter;
    if (voterId) {
      voter = await prisma.voter.findUnique({ where: { id: voterId } });
    } else if (nin) {
      voter = await prisma.voter.findUnique({ where: { nin } });
    }

    if (!voter) {
      return res.status(404).json({ error: 'Voter not found' });
    }

    if (voter.isApproved) {
      return res.json({ message: 'Voter is already approved', voter });
    }

    const updatedVoter = await prisma.voter.update({
      where: { id: voter.id },
      data: { isApproved: true }
    });

    res.json({
      success: true,
      message: 'Voter approved successfully',
      voter: updatedVoter
    });
  } catch (error) {
    console.error('Error approving voter:', error);
    res.status(500).json({ error: 'Voter approval failed' });
  }
});

// 7. POST /api/voter/vote (Atomic Transaction)
app.post('/api/voter/vote', async (req, res) => {
  try {
    const { voterId, nin, candidateId } = req.body;

    if ((!voterId && !nin) || !candidateId) {
      return res.status(400).json({ error: 'voterId (or nin) and candidateId are required' });
    }

    // Execute within Prisma $transaction to guarantee atomic state transition & anti-double-voting
    const result = await prisma.$transaction(async (tx) => {
      // 1. Lock and inspect voter state by voterId or NIN
      let voter = null;
      if (voterId) {
        voter = await tx.voter.findUnique({ where: { id: voterId } }).catch(() => null);
      }
      if (!voter && nin) {
        voter = await tx.voter.findUnique({ where: { nin: nin } }).catch(() => null);
      }

      // If voter record was created offline and not yet in database, create it automatically
      if (!voter && nin) {
        voter = await tx.voter.create({
          data: {
            nin: nin,
            fullName: 'Verified Citizen',
            state: 'Lagos',
            voterCardNo: `VIN-${Math.floor(100000 + Math.random() * 900000)}`,
            isApproved: true,
            hasVoted: false
          }
        });
      }

      if (!voter) {
        throw new Error('VOTER_NOT_FOUND');
      }

      if (voter.hasVoted) {
        throw new Error('ALREADY_VOTED');
      }

      // Ensure voter is approved
      if (!voter.isApproved) {
        await tx.voter.update({
          where: { id: voter.id },
          data: { isApproved: true }
        });
      }

      // 2. Validate candidate with smart ID/name/party fallback matching
      let candidate = null;
      if (candidateId) {
        candidate = await tx.candidate.findUnique({ where: { id: candidateId } }).catch(() => null);
      }

      if (!candidate) {
        const allCandidates = await tx.candidate.findMany({ orderBy: { voteCount: 'desc' } });
        if (candidateId === 'cand-1' || (typeof candidateId === 'string' && candidateId.toLowerCase().includes('obi'))) {
          candidate = allCandidates.find(c => c.name.toLowerCase().includes('obi')) || allCandidates[0];
        } else if (candidateId === 'cand-2' || (typeof candidateId === 'string' && candidateId.toLowerCase().includes('atiku'))) {
          candidate = allCandidates.find(c => c.name.toLowerCase().includes('atiku')) || allCandidates[1] || allCandidates[0];
        } else if (candidateId === 'cand-3' || (typeof candidateId === 'string' && candidateId.toLowerCase().includes('tinubu'))) {
          candidate = allCandidates.find(c => c.name.toLowerCase().includes('tinubu')) || allCandidates[2] || allCandidates[0];
        } else {
          candidate = allCandidates[0];
        }
      }

      if (!candidate) {
        throw new Error('CANDIDATE_NOT_FOUND');
      }

      // 3. Create vote record
      const vote = await tx.vote.create({
        data: {
          voterId: voter.id,
          candidateId: candidate.id,
          state: voter.state
        }
      });

      // 4. Update voter hasVoted status
      await tx.voter.update({
        where: { id: voter.id },
        data: { hasVoted: true }
      });

      // 5. Increment candidate vote count
      const updatedCandidate = await tx.candidate.update({
        where: { id: candidate.id },
        data: { voteCount: { increment: 1 } }
      });

      return { vote, candidate: updatedCandidate };
    });

    res.json({
      success: true,
      message: 'Vote cast successfully!',
      voteId: result.vote.id,
      candidate: result.candidate.name
    });

  } catch (error) {
    console.error('Voting transaction failed:', error.message);

    if (error.message === 'ALREADY_VOTED') {
      return res.status(409).json({ error: 'Double Voting Denied: You have already cast a vote in this election.' });
    }
    if (error.message === 'VOTER_NOT_APPROVED') {
      return res.status(403).json({ error: 'Voter is not yet approved by INEC verification.' });
    }
    if (error.message === 'VOTER_NOT_FOUND') {
      return res.status(404).json({ error: 'Voter ID not registered.' });
    }
    if (error.message === 'CANDIDATE_NOT_FOUND') {
      return res.status(404).json({ error: 'Candidate not found.' });
    }

    res.status(500).json({ error: 'Failed to process vote transaction.' });
  }
});

app.listen(PORT, () => {
  console.log(`[Nigeria SecureVote Ingestion API] Server running on http://localhost:${PORT}`);
  
  // Verify database connection on startup & ensure party names are up to date
  prisma.$connect()
    .then(async () => {
      console.log(`[Database Status] Successfully connected to database via Prisma!`);
      // Update Peter Obi's party to NDC in DB if needed
      await prisma.candidate.updateMany({
        where: { name: { contains: 'Peter Obi' } },
        data: { party: 'NDC (National Democratic Congress)' }
      }).catch(() => {});
    })
    .catch((err) => {
      console.error(`[Database Connection ERROR] Failed to connect to database:`, err.message || err);
    });
});


