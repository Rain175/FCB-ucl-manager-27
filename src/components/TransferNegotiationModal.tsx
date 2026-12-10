import React, { useMemo, useState } from 'react';
import {
  X,
  Handshake,
  UserCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowRight,
} from 'lucide-react';
import { NegotiationLogEntry, PlayerCard, SquadRole } from '../types/game';
import {
  computeBarcaPrestigeScore,
  computeClubInitialAskingM,
  computeSwapPlayerCredit,
  evaluateClubOffer,
  evaluatePlayerContract,
  getPlayerPreferredRole,
  getTargetMeta,
} from '../utils/negotiation';

interface TransferNegotiationModalProps {
  player: PlayerCard;
  budgetM: number;
  clubRoster: PlayerCard[];
  startingXI: PlayerCard[];
  startingXIIds: string[];
  teamOvr: number;
  morale: number;
  uclTitlesWon: number;
  onCompleteDeal: (deal: {
    player: PlayerCard;
    cashFeeM: number;
    swapPlayerId: string | null;
    wageK: number;
    contractYears: number;
    squadRole: SquadRole;
  }) => void;
  onWalkAway: (playerId: string) => void;
  onClose: () => void;
}

export const TransferNegotiationModal: React.FC<TransferNegotiationModalProps> = ({
  player,
  budgetM,
  clubRoster,
  startingXI,
  startingXIIds,
  teamOvr,
  morale,
  uclTitlesWon,
  onCompleteDeal,
  onWalkAway,
  onClose,
}) => {
  const meta = useMemo(() => getTargetMeta(player), [player]);
  const initialAskingM = useMemo(() => computeClubInitialAskingM(player, meta), [player, meta]);
  const minWalkFloorM = useMemo(
    () => Math.max(6, Math.round(initialAskingM * 0.89)),
    [initialAskingM]
  );

  const [step, setStep] = useState<'club' | 'player' | 'done' | 'failed'>('club');

  // Step A: Club-to-Club state
  const [cashOfferM, setCashOfferM] = useState<number>(() =>
    Math.min(Math.floor(budgetM), Math.max(5, Math.round(player.marketValueM * 0.95)))
  );
  const [swapPlayerId, setSwapPlayerId] = useState<string>('');
  const [clubRound, setClubRound] = useState(1);
  const [clubPatience, setClubPatience] = useState(100);
  const [currentAskingM, setCurrentAskingM] = useState(initialAskingM);
  const [agreedCashM, setAgreedCashM] = useState(0);
  const [agreedSwapId, setAgreedSwapId] = useState<string | null>(null);

  // Step B: Player Contract state
  const prestigeScore = useMemo(
    () => computeBarcaPrestigeScore(teamOvr, morale, uclTitlesWon),
    [teamOvr, morale, uclTitlesWon]
  );
  const { preferredRole, positionComparisonText } = useMemo(
    () => getPlayerPreferredRole(player, startingXI),
    [player, startingXI]
  );
  const [offeredWageK, setOfferedWageK] = useState<number>(() =>
    Math.round(meta.currentWageK * 1.1)
  );
  const [offeredYears, setOfferedYears] = useState<number>(player.age >= 29 ? 3 : 4);
  const [offeredRole, setOfferedRole] = useState<SquadRole>(preferredRole);
  const [playerRound, setPlayerRound] = useState(1);
  const [playerPatience, setPlayerPatience] = useState(100);

  // Shared negotiation history log
  const [history, setHistory] = useState<NegotiationLogEntry[]>([
    {
      id: 'init-1',
      step: 'club',
      sender: 'club',
      text: `${meta.sellingClub}: "Welcome. ${player.name} (${player.ovr} ${player.position}, ${meta.contractYearsLeft}y deal) is a ${meta.squadImportance.toLowerCase()} player for us. We value him around €${initialAskingM}M."`,
    },
  ]);

  const swappableReserves = useMemo(() => {
    if (clubRoster.length <= 14) return [];
    return clubRoster
      .filter((p) => !startingXIIds.includes(p.id))
      .sort((a, b) => b.marketValueM - a.marketValueM);
  }, [clubRoster, startingXIIds]);

  const selectedSwapPlayer = useMemo(
    () => swappableReserves.find((p) => p.id === swapPlayerId) ?? null,
    [swappableReserves, swapPlayerId]
  );
  const swapCreditM = computeSwapPlayerCredit(selectedSwapPlayer);
  const totalPackageM = Number((cashOfferM + swapCreditM).toFixed(1));
  const exceedsBudget = cashOfferM > budgetM || cashOfferM < 0;

  const appendHistory = (entry: Omit<NegotiationLogEntry, 'id'>) => {
    setHistory((prev) => [
      ...prev,
      { ...entry, id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
    ]);
  };

  const handleSubmitClubOffer = () => {
    if (exceedsBudget || step !== 'club') return;

    appendHistory({
      step: 'club',
      sender: 'barca',
      text: `Barça Offer (Round ${clubRound}): €${cashOfferM.toFixed(1)}M cash${
        selectedSwapPlayer
          ? ` + ${selectedSwapPlayer.shortName} (swap credit €${swapCreditM}M) = €${totalPackageM.toFixed(1)}M`
          : ''
      }.`,
    });

    const evalRes = evaluateClubOffer({
      player,
      meta,
      cashOfferM,
      swapPlayer: selectedSwapPlayer,
      currentAskingM,
      minWalkFloorM,
      round: clubRound,
      patience: clubPatience,
    });

    appendHistory({
      step: 'club',
      sender: 'club',
      text: evalRes.message,
    });

    if (evalRes.outcome === 'ACCEPTED') {
      setAgreedCashM(cashOfferM);
      setAgreedSwapId(selectedSwapPlayer?.id ?? null);
      setStep('player');
      appendHistory({
        step: 'player',
        sender: 'system',
        text: `Step A Complete! Entering personal contract talks with ${player.shortName}’s camp.`,
      });
      return;
    }

    if (evalRes.outcome === 'WALKED_AWAY') {
      setClubPatience(0);
      setStep('failed');
      onWalkAway(player.id);
      return;
    }

    setCurrentAskingM(evalRes.nextAskingM);
    setClubPatience((p) => Math.max(10, p + evalRes.patienceDelta));
    setClubRound((r) => r + 1);
  };

  const handleSubmitPlayerContract = () => {
    if (step !== 'player') return;

    appendHistory({
      step: 'player',
      sender: 'barca',
      text: `Barça Contract Offer (Round ${playerRound}): €${offeredWageK}K/wk · ${offeredYears} years · ${offeredRole} role.`,
    });

    const evalRes = evaluatePlayerContract({
      player,
      meta,
      offeredWageK,
      offeredYears,
      offeredRole,
      prestigeScore,
      preferredRole,
      round: playerRound,
      patience: playerPatience,
    });

    appendHistory({
      step: 'player',
      sender: 'player',
      text: evalRes.message,
    });

    if (evalRes.outcome === 'ACCEPTED') {
      setStep('done');
      onCompleteDeal({
        player,
        cashFeeM: agreedCashM,
        swapPlayerId: agreedSwapId,
        wageK: offeredWageK,
        contractYears: offeredYears,
        squadRole: offeredRole,
      });
      return;
    }

    if (evalRes.outcome === 'WALKED_AWAY') {
      setPlayerPatience(0);
      setStep('failed');
      onWalkAway(player.id);
      return;
    }

    setPlayerPatience((p) => Math.max(10, p - 34));
    setPlayerRound((r) => r + 1);
  };

  const agreedSwapObj = agreedSwapId
    ? clubRoster.find((p) => p.id === agreedSwapId) ?? null
    : null;

  const sliderMaxCash = Math.max(
    10,
    Math.ceil(Math.max(budgetM, initialAskingM * 1.15))
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="neg-modal-title"
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-xl border border-white/15 bg-[#0F172A] shadow-2xl flex flex-col overflow-hidden">
        {/* Header + 2-Step Indicator */}
        <div className="px-6 py-4 bg-[#0A1022] border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2
              id="neg-modal-title"
              className="font-[var(--font-display)] text-2xl font-bold text-white"
            >
              Transfer Negotiation · {player.name}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {player.ovr} {player.position} · Age {player.age} · {meta.sellingClub} · Contract{' '}
              {meta.contractYearsLeft}y left · {meta.squadImportance}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold">
              <span
                className={
                  step === 'club'
                    ? 'text-cyan-300'
                    : 'text-emerald-400'
                }
              >
                Step A: Club Fee
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
              <span
                className={
                  step === 'player'
                    ? 'text-cyan-300'
                    : step === 'done'
                    ? 'text-emerald-400'
                    : 'text-slate-500'
                }
              >
                Step B: Player Terms
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close negotiation modal"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body Split: Left Controls | Right Negotiation History */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
          {/* LEFT: Active Negotiation Controls */}
          <div className="lg:col-span-7 p-6 space-y-5">
            {/* Budget & Club Valuation Summary */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10 text-xs">
              <span>
                Available Budget{' '}
                <strong className="font-[var(--font-mono)] tabular-nums text-emerald-400 text-sm">
                  €{budgetM.toFixed(1)}M
                </strong>
              </span>
              <span>
                Market Value{' '}
                <strong className="font-[var(--font-mono)] tabular-nums text-white text-sm">
                  €{player.marketValueM}M
                </strong>
              </span>
              <span>
                Current Wage{' '}
                <strong className="font-[var(--font-mono)] tabular-nums text-slate-300">
                  €{meta.currentWageK}K/wk
                </strong>
              </span>
            </div>

            {/* STEP A: CLUB NEGOTIATION */}
            {step === 'club' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-[var(--font-display)] text-lg font-bold text-white inline-flex items-center gap-2">
                    <Handshake className="w-4 h-4 text-cyan-300" />
                    Step A: Negotiate with {meta.sellingClub}
                  </h3>
                  <span className="font-[var(--font-mono)] tabular-nums text-xs text-slate-300">
                    Round {clubRound}/4 · Patience {clubPatience}%
                  </span>
                </div>

                {/* Patience Bar */}
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      clubPatience >= 60
                        ? 'bg-emerald-400'
                        : clubPatience >= 35
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${clubPatience}%` }}
                  />
                </div>

                {/* Cash Offer Slider + Input */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="cash-fee-input" className="font-semibold text-slate-200">
                      Cash Transfer Fee (€M)
                    </label>
                    <span className="font-[var(--font-mono)] tabular-nums text-cyan-300">
                      Club Asking: €{currentAskingM}M
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={1}
                      max={sliderMaxCash}
                      step={1}
                      value={Math.min(sliderMaxCash, cashOfferM)}
                      onChange={(e) => setCashOfferM(Number(e.target.value))}
                      className="flex-1 accent-[#22D3EE]"
                    />
                    <input
                      id="cash-fee-input"
                      type="number"
                      min={0}
                      max={500}
                      value={cashOfferM}
                      onChange={(e) => setCashOfferM(Math.max(0, Number(e.target.value)))}
                      className="w-24 px-2.5 py-1.5 rounded-lg bg-[#0A1022] border border-white/15 text-sm font-[var(--font-mono)] tabular-nums text-white text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    />
                  </div>
                </div>

                {/* Optional Swap Player */}
                <div className="space-y-2">
                  <label htmlFor="swap-player-select" className="block text-xs font-semibold text-slate-200">
                    Optional Player-Plus-Cash Swap (Reserves Only)
                  </label>
                  <select
                    id="swap-player-select"
                    value={swapPlayerId}
                    onChange={(e) => setSwapPlayerId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0A1022] border border-white/15 text-xs sm:text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <option value="">No Swap Player (Cash Fee Only)</option>
                    {swappableReserves.map((res) => (
                      <option key={res.id} value={res.id}>
                        {res.shortName} ({res.ovr} {res.position}) — Swap Credit +€
                        {computeSwapPlayerCredit(res)}M
                      </option>
                    ))}
                  </select>
                </div>

                {/* Package Summary */}
                <div className="p-3.5 rounded-lg bg-[#0A1022] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-[var(--font-mono)] tabular-nums">
                  <span className="text-slate-300">
                    Total Deal Value:{' '}
                    <strong className="text-white text-sm">€{totalPackageM.toFixed(1)}M</strong>
                  </span>
                  <span className="text-slate-400">
                    Cash: €{cashOfferM.toFixed(1)}M
                    {selectedSwapPlayer ? ` + Swap: €${swapCreditM}M` : ''}
                  </span>
                </div>

                {exceedsBudget && (
                  <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-400/40 text-xs text-rose-200 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>
                      Cash offer (€{cashOfferM.toFixed(1)}M) exceeds your available transfer budget (€
                      {budgetM.toFixed(1)}M). Lower the fee or include a reserve swap player.
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={exceedsBudget || cashOfferM <= 0}
                  onClick={handleSubmitClubOffer}
                  className="w-full py-3 px-4 rounded-lg bg-[#004D98] hover:bg-[#005BB5] disabled:bg-white/5 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors"
                >
                  Submit Offer to {meta.sellingClub}
                </button>
              </div>
            )}

            {/* STEP B: PLAYER CONTRACT NEGOTIATION */}
            {step === 'player' && (
              <div className="space-y-4">
                <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-400/35 text-xs text-emerald-200">
                  Club Fee Agreed: €{agreedCashM.toFixed(1)}M
                  {agreedSwapObj ? ` + ${agreedSwapObj.shortName}` : ''} with {meta.sellingClub}.
                </div>

                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-[var(--font-display)] text-lg font-bold text-white inline-flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-cyan-300" />
                    Step B: Personal Terms with {player.shortName}
                  </h3>
                  <span className="font-[var(--font-mono)] tabular-nums text-xs text-slate-300">
                    Round {playerRound}/3 · Patience {playerPatience}%
                  </span>
                </div>

                <div className="text-xs text-slate-300 space-y-1">
                  <p>
                    Barça Prestige:{' '}
                    <strong className="text-cyan-300 font-[var(--font-mono)]">
                      {prestigeScore}/99
                    </strong>{' '}
                    · Expected Role:{' '}
                    <strong className="text-white">{preferredRole}</strong>
                  </p>
                  <p className="text-slate-400">{positionComparisonText}</p>
                </div>

                {/* Wage Offer Slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="wage-offer-input" className="font-semibold text-slate-200">
                      Weekly Wage Offer (€K/week)
                    </label>
                    <span className="font-[var(--font-mono)] tabular-nums text-slate-400">
                      Current: €{meta.currentWageK}K/wk
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={60}
                      max={480}
                      step={5}
                      value={offeredWageK}
                      onChange={(e) => setOfferedWageK(Number(e.target.value))}
                      className="flex-1 accent-[#22D3EE]"
                    />
                    <input
                      id="wage-offer-input"
                      type="number"
                      min={40}
                      max={600}
                      step={5}
                      value={offeredWageK}
                      onChange={(e) => setOfferedWageK(Math.max(40, Number(e.target.value)))}
                      className="w-24 px-2.5 py-1.5 rounded-lg bg-[#0A1022] border border-white/15 text-sm font-[var(--font-mono)] tabular-nums text-white text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    />
                  </div>
                </div>

                {/* Contract Length */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-200">Contract Length</span>
                  <div className="grid grid-cols-4 gap-2">
                    {[2, 3, 4, 5].map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setOfferedYears(yr)}
                        className={`py-2 rounded-lg text-xs font-semibold border transition-colors ${
                          offeredYears === yr
                            ? 'bg-[#004D98] border-cyan-400 text-white'
                            : 'bg-[#0A1022] border-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        {yr} Years
                      </button>
                    ))}
                  </div>
                </div>

                {/* Squad Role */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-200">Squad Role</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Starter', 'Rotation', 'Prospect'] as SquadRole[]).map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setOfferedRole(role)}
                        className={`py-2 rounded-lg text-xs font-semibold border transition-colors ${
                          offeredRole === role
                            ? 'bg-[#A50044] border-[#D4AF37]/70 text-white'
                            : 'bg-[#0A1022] border-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSubmitPlayerContract}
                  className="w-full py-3 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
                >
                  Present Contract to {player.shortName}
                </button>
              </div>
            )}

            {/* DEAL COMPLETED */}
            {step === 'done' && (
              <div className="py-6 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <div>
                  <h3 className="font-[var(--font-display)] text-2xl font-bold text-white">
                    Transfer Completed!
                  </h3>
                  <p className="text-sm text-slate-300 mt-1">
                    {player.name} joined FC Barcelona for €{agreedCashM.toFixed(1)}M
                    {agreedSwapObj ? ` + ${agreedSwapObj.shortName}` : ''} on a {offeredYears}-year{' '}
                    {offeredRole} deal (€{offeredWageK}K/wk).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-lg bg-[#004D98] hover:bg-[#005BB5] text-white text-sm font-semibold"
                >
                  Return to Transfers
                </button>
              </div>
            )}

            {/* NEGOTIATION COLLAPSED */}
            {step === 'failed' && (
              <div className="py-6 text-center space-y-4">
                <XCircle className="w-12 h-12 text-rose-400 mx-auto" />
                <div>
                  <h3 className="font-[var(--font-display)] text-2xl font-bold text-white">
                    Talks Broken Down
                  </h3>
                  <p className="text-sm text-slate-300 mt-1">
                    Negotiations for {player.name} collapsed. No transfer budget was spent, and talks are paused until the next transfer window.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-semibold"
                >
                  Close Negotiation Room
                </button>
              </div>
            )}
          </div>

          {/* RIGHT: Negotiation History */}
          <div className="lg:col-span-5 p-6 bg-[#0A1022]/60 flex flex-col">
            <h3 className="font-[var(--font-display)] text-lg font-bold text-white mb-3">
              Negotiation History
            </h3>
            <div className="flex-1 max-h-[380px] overflow-y-auto space-y-2.5 pr-1">
              {history.map((item) => {
                const style =
                  item.sender === 'barca'
                    ? 'bg-[#004D98]/25 border-cyan-400/35 text-slate-100'
                    : item.sender === 'club'
                    ? 'bg-[#0F172A] border-white/10 text-slate-200'
                    : item.sender === 'player'
                    ? 'bg-[#A50044]/20 border-[#D4AF37]/35 text-slate-100'
                    : 'bg-emerald-950/40 border-emerald-400/30 text-emerald-200';

                return (
                  <div key={item.id} className={`p-3 rounded-lg border text-xs leading-relaxed ${style}`}>
                    {item.text}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
