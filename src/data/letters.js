function getUclLeagueWins(career) {
  if (!career || !Array.isArray(career.leagueSchedule)) return 0;
  return career.leagueSchedule.filter((m) => m.played && m.barcaGoals > m.oppGoals).length;
}

function getYouthPromotions(career) {
  if (!career) return 0;
  const fromCounter = career.youthPromotionsCount ?? 0;
  const fromRoster = Array.isArray(career.clubRoster)
    ? career.clubRoster.filter((p) => typeof p.id === 'string' && p.id.startsWith('masia-')).length
    : 0;
  return Math.max(fromCounter, fromRoster);
}

export const MILESTONE_LETTERS = [
  {
    id: 'letter-1',
    number: 1,
    sender: 'Elena',
    location: 'Gràcia, Barcelona',
    title: 'Before the Floodlights Cool',
    milestoneLabel: 'Win your 1st official match as FC Barcelona Manager',
    checkUnlocked: (career) => (career.wins ?? 0) >= 1,
    getProgress: (career) => {
      const cur = Math.min(1, career?.wins ?? 0);
      return { current: cur, target: 1, label: `${cur}/1 Official Win` };
    },
    paragraphs: [
      'I watched the final whistle from the small television at my parents’ bakery because I knew if I came to the stadium tonight I’d cry before you even reached the tunnel. Your first victory as Barça manager—and you actually stood in that technical area at Camp Nou.',
      'People only see the crest on your coat now. They didn’t see you sketching pressing traps on paper napkins at midnight, wondering if anyone would ever trust someone without a famous surname to lead this club.',
      'Keep your notebook close, protect the kids from La Masia, and promise me you’ll still come home for Sunday coffee when the pressure gets loud.',
    ],
    signOff: 'Always in your corner, Elena',
  },
  {
    id: 'letter-2',
    number: 2,
    sender: 'Elena',
    location: 'Les Corts, Barcelona',
    title: 'Five Nights They Started Believing',
    milestoneLabel: 'Earn 5 official victories across all competitions',
    checkUnlocked: (career) => (career.wins ?? 0) >= 5,
    getProgress: (career) => {
      const cur = Math.min(5, career?.wins ?? 0);
      return { current: cur, target: 5, label: `${cur}/5 Official Wins` };
    },
    paragraphs: [
      'Five wins already, and half the metro car was arguing about your midfield structure all the way up Diagonal this morning. That’s how you know Barcelona has noticed you—not when they applaud, but when every café in town thinks they can debate your tactics.',
      'I noticed how calm you looked on the touchline during the second half. Even when the legs got heavy, you didn’t panic and abandon your ideas.',
      'Hold onto that nerve. Tougher nights are waiting outside Catalonia, and the board here forgets yesterday’s applause faster than anyone.',
    ],
    signOff: 'Proud of you, Elena',
  },
  {
    id: 'letter-3',
    number: 3,
    sender: 'Elena',
    location: 'Eixample, Barcelona',
    title: 'Three European Nights Under the Crest',
    milestoneLabel: 'Win 3 UEFA Champions League League Phase matches',
    checkUnlocked: (career) => getUclLeagueWins(career) >= 3,
    getProgress: (career) => {
      const cur = Math.min(3, getUclLeagueWins(career));
      return { current: cur, target: 3, label: `${cur}/3 UCL League Wins` };
    },
    paragraphs: [
      'Three Champions League victories in the league phase—even the sharpest skeptics on Catalan radio had to pause tonight. European nights have a different heartbeat, and your side finally marched to it.',
      'You barely mentioned the scoreline when you called—you only talked about defending the transitions, fighting for every second ball, and making the squad suffer together for ninety minutes.',
      'Keep banking those European points. One slip away from home can undo weeks of work, so don’t let your guard drop for a second.',
    ],
    signOff: 'Get some rest tonight, Elena',
  },
  {
    id: 'letter-4',
    number: 4,
    sender: 'Elena',
    location: 'Ciutat Esportiva, Sant Joan Despí',
    title: 'One of Our Own Steps Up',
    milestoneLabel: 'Promote 1 La Masia youth player in Transfers & Scouting',
    checkUnlocked: (career) => getYouthPromotions(career) >= 1,
    getProgress: (career) => {
      const cur = Math.min(1, getYouthPromotions(career));
      return { current: cur, target: 1, label: `${cur}/1 Youth Promoted` };
    },
    paragraphs: [
      'I heard about the kid you called up from La Masia this week—apparently his parents were crying outside the training ground gates before his boots even touched the first-team locker room.',
      'I remembered the winter at the youth pitches when you swore football wasn’t about buying strangers, it was about trusting academy minds who grew up dreaming of this shirt. You kept that promise.',
      'Give the boy minutes when the legs tire, shield him from the papers when he makes mistakes, and let this city remember what its own grass can grow.',
    ],
    signOff: 'With all my love, Elena',
  },
  {
    id: 'letter-5',
    number: 5,
    sender: 'Elena',
    location: 'Montjuïc Overlook',
    title: 'Through to the Knockout Fires',
    milestoneLabel: 'Qualify from the UCL League Phase into the Knockouts',
    checkUnlocked: (career) =>
      career.campaignPhase === 'KNOCKOUTS' ||
      career.campaignStatus === 'CHAMPION' ||
      (career.uclTitlesWon ?? 0) >= 1,
    getProgress: (career) => {
      const done =
        career?.campaignPhase === 'KNOCKOUTS' ||
        career?.campaignStatus === 'CHAMPION' ||
        (career?.uclTitlesWon ?? 0) >= 1;
      if (done) return { current: 1, target: 1, label: 'Qualified for Knockouts' };
      const played = Array.isArray(career?.leagueSchedule)
        ? career.leagueSchedule.filter((m) => m.played).length
        : 0;
      return { current: played, target: 8, label: `${played}/8 League Matches (Top 16 Needed)` };
    },
    paragraphs: [
      'We’re in the Champions League knockouts! I still have the torn ticket stub from our upper-tier seats years ago when we promised each other we’d see Europe bow to Barcelona again.',
      'From here on, there is nowhere left to hide—two legs, hostile away atmospheres, and ninety-minute mistakes that echo for years. Every substitution and stamina call matters now.',
      'Walk out under those Tuesday lights like you belong there. Because you earned every inch of that touchline.',
    ],
    signOff: 'Bring them home, Elena',
  },
  {
    id: 'letter-6',
    number: 6,
    sender: 'Elena',
    location: 'Plaça de Catalunya',
    title: 'Silverware Back in Catalonia',
    milestoneLabel: 'Win a domestic trophy (Supercopa de España or Copa del Rey)',
    checkUnlocked: (career) => (career.cupsWon ?? 0) >= 1,
    getProgress: (career) => {
      const cur = Math.min(1, career?.cupsWon ?? 0);
      return { current: cur, target: 1, label: `${cur}/1 Domestic Trophy` };
    },
    paragraphs: [
      'I stepped onto the balcony tonight and could hear horns and singing drifting all the way up from the avenues. You brought a trophy back to Barcelona and made this city feel weightless again.',
      'Even your toughest critics on the radio sounded stunned trying to explain how your side ground out a final under that much pressure.',
      'Enjoy the confetti tonight—because tomorrow morning the European knockout bracket is waiting, and neither of us came this far just to stop here.',
    ],
    signOff: 'Can’t stop smiling, Elena',
  },
  {
    id: 'letter-7',
    number: 7,
    sender: 'Elena',
    location: 'Outside Gate 14, Camp Nou',
    title: 'Ninety Minutes From Immortality',
    milestoneLabel: 'Reach the UEFA Champions League Final',
    checkUnlocked: (career) =>
      career.skillStats?.highestRoundReached === 'FINAL' ||
      (career.uclTitlesWon ?? 0) >= 1,
    getProgress: (career) => {
      const reached =
        career?.skillStats?.highestRoundReached === 'FINAL' ||
        (career?.uclTitlesWon ?? 0) >= 1;
      const stage = career?.skillStats?.highestRoundReached ?? 'R16';
      return {
        current: reached ? 1 : 0,
        target: 1,
        label: reached ? 'Reached UCL Final' : `Best Stage: ${stage} (Need FINAL)`,
      };
    },
    paragraphs: [
      'I’m writing this with shaking hands before your plane leaves for the Final. I packed the old blaugrana scarf you gave me when you coached the U-16s—the frayed one with the crooked stitching.',
      'Ninety minutes. Maybe extra time, maybe penalties, maybe heartbreak—none of that can erase how far you’ve carried this club back toward its soul.',
      'Pick your bravest eleven, trust the work you put into every single session since July 1, and leave everything on that grass. I’ll be watching from row twelve behind the dugout.',
    ],
    signOff: 'See you on the other side, Elena',
  },
  {
    id: 'letter-8',
    number: 8,
    sender: 'Elena',
    location: 'Home, Barcelona',
    title: 'Champions of Europe',
    milestoneLabel: 'Win the UEFA Champions League Final',
    checkUnlocked: (career) => (career.uclTitlesWon ?? 0) >= 1,
    getProgress: (career) => {
      const cur = Math.min(1, career?.uclTitlesWon ?? 0);
      return { current: cur, target: 1, label: `${cur}/1 UCL Trophy` };
    },
    paragraphs: [
      'You actually lifted the European Cup. I’m sitting in the kitchen with the television still playing the trophy parade, trying to remember the nights we wondered if this club would ever touch that silver handle again.',
      'Nothing came easy this season—not the away trips, not the injuries, not the nights the board doubted every decision you made. You earned every single centimeter of that medal.',
      'Now a whole new generation inside La Masia is lining up at the academy gates because of what you built here. Whenever you’re ready, step back onto the grass as one of those 17-year-old kids yourself—you’ve conquered Europe as Manager.',
    ],
    signOff: 'Forever proud, Elena',
  },
];

export function evaluateUnlockedLetters(career) {
  if (!career || career.mode !== 'MANAGER') {
    return { unlockedIds: [], newlyUnlockedIds: [] };
  }
  const previousSet = new Set(career.unlockedLetterIds ?? []);
  const unlockedIds = [];
  const newlyUnlockedIds = [];

  MILESTONE_LETTERS.forEach((letter) => {
    if (letter.checkUnlocked(career)) {
      unlockedIds.push(letter.id);
      if (!previousSet.has(letter.id)) {
        newlyUnlockedIds.push(letter.id);
      }
    }
  });

  return { unlockedIds, newlyUnlockedIds };
}
