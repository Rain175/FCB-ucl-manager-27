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
import {
  computeBarcaPrestigeScore,
  computeClubInitialAskingM,
  computeSwapPlayerCredit,
  evaluateClubOffer,
  evaluatePlayerContract,
  getPlayerPreferredRole,
  getTargetMeta,
} from '../utils/negotiation';

export const TransferNegotiationModal = ({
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

  const [step, setStep] = useState('club');

  // Step A: Club-to-Club state
  const [cashOfferM, setCashOfferM] = useState(() =>
    Math.min(Math.floor(budgetM), Math.max(5, Math.round(player.marketValueM * 0.95)))
  );
  const [swapPlayerId, setSwapPlayerId] = useState('');
  const [clubRound, setClubRound] = useState(1);
  const [clubPatience, setClubPatience] = useState(100);
  const [currentAskingM, setCurrentAskingM] = useState(initialAskingM);
  const [agreedCashM, setAgreedCashM] = useState(0);
  const [agreedSwapId, setAgreedSwapId] = useState(null);

  // Step B: Player Contract state
  const prestigeScore = useMemo(
    () => computeBarcaPrestigeScore(teamOvr, morale, uclTitlesWon),
    [teamOvr, morale, uclTitlesWon]
  );
  const { preferredRole, positionComparisonText } = useMemo(
    () => getPlayerPreferredRole(player, startingXI),
    [player, startingXI]
  );
  const [offeredWageK, setOfferedWageK] = useState(() =>
    Math.round(meta.currentWageK * 1.1)
  );
  const [offeredYears, setOfferedYears] = useState(player.age >= 29 ? 3 : 4);
  const [offeredRole, setOfferedRole] = useState(preferredRole);
  const [playerRound, setPlayerRound] = useState(1);
  const [playerPatience, setPlayerPatience] = useState(100);

  // Shared negotiation history log
  const [history, setHistory] = useState([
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

  const appendHistory = (entry) => {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0C0E]/92 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="neg-modal-title"
    >
      <div className="w-full max-w-5xl max-h-[92vh] border border-[#262C33] bg-[#161A1E] telemetry-frame flex flex-col overflow-hidden">
        {/* Header + 2-Step Indicator */}
        <div className="px-6 py-4 bg-[#111418] border-b border-[#262C33] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-[var(--font-mono)] uppercase tracking-[0.2em] text-[#00FF87]">
              TRANSFER DESK // DEAL ROOM
            </p>
            <h2
              id="neg-modal-title"
              className="font-[var(--font-display)] text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#F4F6F8] leading-none mt-0.5"
            >
              Transfer Negotiation · {player.name}
            </h2>
            <p className="text-xs text-[#7A8591] mt-1 font-[var(--font-mono)]">
              {player.ovr} {player.position} · Age {player.age} · {meta.sellingClub} · Contract{' '}
              {meta.contractYearsLeft}y left · {meta.squadImportance}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-[11px] font-[var(--font-mono)] uppercase font-bold">
              <span
                className={`skew-badge px-2.5 py-1 ${
                  step === 'club'
                    ? 'bg-[#00FF87] text-[#0A0C0E]'
                    : 'bg-[#161A1E] border border-[#00FF87]/50 text-[#00FF87]'
                }`}
              >
                <span className="skew-badge-inner">Step A: Club Fee</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#7A8591]" />
              <span
                className={`skew-badge px-2.5 py-1 ${
                  step === 'player'
                    ? 'bg-[#00FF87] text-[#0A0C0E]'
                    : step === 'done'
                    ? 'bg-[#161A1E] border border-[#00FF87]/50 text-[#00FF87]'
                    : 'bg-[#161A1E] border border-[#262C33] text-[#7A8591]'
                }`}
              >
                <span className="skew-badge-inner">Step B: Player Terms</span>
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close negotiation modal"
              className="p-2 rounded-[2px] border border-[#262C33] bg-[#161A1E] text-[#7A8591] hover:text-[#F4F6F8] hover:border-[#37404A] transition-colors duration-150"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body Split: Left Controls | Right Negotiation History */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-[#262C33]">
          {/* LEFT: Active Negotiation Controls */}
          <div className="lg:col-span-7 p-6 space-y-5">
            {/* Budget & Club Valuation Summary */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#262C33] text-xs">
              <span className="text-[#7A8591]">
                Available Budget{' '}
                <strong className="font-[var(--font-mono)] tabular-nums text-[#00FF87] text-sm ml-1">
                  €{budgetM.toFixed(1)}M
                </strong>
              </span>
              <span className="text-[#7A8591]">
                Market Value{' '}
                <strong className="font-[var(--font-mono)] tabular-nums text-[#F4F6F8] text-sm ml-1">
                  €{player.marketValueM}M
                </strong>
              </span>
              <span className="text-[#7A8591]">
                Current Wage{' '}
                <strong className="font-[var(--font-mono)] tabular-nums text-[#F4F6F8] ml-1">
                  €{meta.currentWageK}K/wk
                </strong>
              </span>
            </div>

            {/* STEP A: CLUB NEGOTIATION */}
            {step === 'club' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-[var(--font-display)] text-xl font-black uppercase tracking-tight text-[#F4F6F8] inline-flex items-center gap-2">
                    <Handshake className="w-4 h-4 text-[#00FF87]" />
                    Step A: Negotiate with {meta.sellingClub}
                  </h3>
                  <span className="font-[var(--font-mono)] tabular-nums text-xs text-[#7A8591]">
                    Round {clubRound}/4 · Patience {clubPatience}%
                  </span>
                </div>

                {/* Patience Bar */}
                <div className="w-full h-1.5 rounded-[1px] bg-[#262C33] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      clubPatience >= 60
                        ? 'bg-[#00FF87]'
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
                    <label
                      htmlFor="cash-fee-input"
                      className="font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591]"
                    >
                      Cash Transfer Fee (€M)
                    </label>
                    <span className="font-[var(--font-mono)] tabular-nums text-amber-400 font-semibold">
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
                      className="flex-1 accent-[#00FF87]"
                    />
                    <input
                      id="cash-fee-input"
                      type="number"
                      min={0}
                      max={500}
                      value={cashOfferM}
                      onChange={(e) => setCashOfferM(Math.max(0, Number(e.target.value)))}
                      className="w-24 px-2.5 py-1.5 rounded-[2px] bg-[#111418] border border-[#262C33] text-sm font-[var(--font-mono)] tabular-nums text-[#F4F6F8] text-right focus-visible:outline-none focus-visible:border-[#00FF87]"
                    />
                  </div>
                </div>

                {/* Optional Swap Player */}
                <div className="space-y-2">
                  <label
                    htmlFor="swap-player-select"
                    className="block text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591]"
                  >
                    Optional Player-Plus-Cash Swap (Reserves Only)
                  </label>
                  <select
                    id="swap-player-select"
                    value={swapPlayerId}
                    onChange={(e) => setSwapPlayerId(e.target.value)}
                    className="w-full px-3 py-2 rounded-[2px] bg-[#111418] border border-[#262C33] text-xs sm:text-sm text-[#F4F6F8] focus-visible:outline-none focus-visible:border-[#00FF87]"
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
                <div className="p-3.5 border border-[#262C33] bg-[#111418] flex flex-wrap items-center justify-between gap-2 text-xs font-[var(--font-mono)] tabular-nums">
                  <span className="text-[#7A8591]">
                    Total Deal Value:{' '}
                    <strong className="text-[#00FF87] text-sm ml-1">€{totalPackageM.toFixed(1)}M</strong>
                  </span>
                  <span className="text-[#7A8591]">
                    Cash: €{cashOfferM.toFixed(1)}M
                    {selectedSwapPlayer ? ` + Swap: €${swapCreditM}M` : ''}
                  </span>
                </div>

                {exceedsBudget && (
                  <div className="p-3 border border-rose-500/60 bg-rose-500/10 text-xs text-rose-300 flex items-center gap-2">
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
                  className="w-full py-3 px-4 chamfer-sm bg-[#00FF87] hover:bg-[#33FF9F] disabled:bg-[#111418] disabled:text-[#7A8591] disabled:border disabled:border-[#262C33] disabled:cursor-not-allowed text-[#0A0C0E] font-[var(--font-display)] text-base font-black uppercase tracking-wider transition-colors duration-150"
                >
                  Submit Offer to {meta.sellingClub}
                </button>
              </div>
            )}

            {/* STEP B: PLAYER CONTRACT NEGOTIATION */}
            {step === 'player' && (
              <div className="space-y-4">
                <div className="p-3 border border-[#00FF87]/50 bg-[#00FF87]/10 text-xs font-[var(--font-mono)] text-[#00FF87]">
                  Club Fee Agreed: €{agreedCashM.toFixed(1)}M
                  {agreedSwapObj ? ` + ${agreedSwapObj.shortName}` : ''} with {meta.sellingClub}.
                </div>

                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-[var(--font-display)] text-xl font-black uppercase tracking-tight text-[#F4F6F8] inline-flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#00FF87]" />
                    Step B: Personal Terms with {player.shortName}
                  </h3>
                  <span className="font-[var(--font-mono)] tabular-nums text-xs text-[#7A8591]">
                    Round {playerRound}/3 · Patience {playerPatience}%
                  </span>
                </div>

                <div className="text-xs text-[#F4F6F8] space-y-1">
                  <p>
                    Barça Prestige:{' '}
                    <strong className="text-[#00FF87] font-[var(--font-mono)]">
                      {prestigeScore}/99
                    </strong>{' '}
                    · Expected Role:{' '}
                    <strong className="text-[#F4F6F8]">{preferredRole}</strong>
                  </p>
                  <p className="text-[#7A8591]">{positionComparisonText}</p>
                </div>

                {/* Wage Offer Slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="wage-offer-input"
                      className="font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591]"
                    >
                      Weekly Wage Offer (€K/week)
                    </label>
                    <span className="font-[var(--font-mono)] tabular-nums text-[#7A8591]">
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
                      className="flex-1 accent-[#00FF87]"
                    />
                    <input
                      id="wage-offer-input"
                      type="number"
                      min={40}
                      max={600}
                      step={5}
                      value={offeredWageK}
                      onChange={(e) => setOfferedWageK(Math.max(40, Number(e.target.value)))}
                      className="w-24 px-2.5 py-1.5 rounded-[2px] bg-[#111418] border border-[#262C33] text-sm font-[var(--font-mono)] tabular-nums text-[#F4F6F8] text-right focus-visible:outline-none focus-visible:border-[#00FF87]"
                    />
                  </div>
                </div>

                {/* Contract Length */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591]">
                    Contract Length
                  </span>
                  <div className="grid grid-cols-4 gap-2">
                    {[2, 3, 4, 5].map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setOfferedYears(yr)}
                        className={`py-2 rounded-[2px] text-xs font-[var(--font-mono)] font-bold uppercase border transition-colors duration-150 ${
                          offeredYears === yr
                            ? 'bg-[#00FF87] border-[#00FF87] text-[#0A0C0E]'
                            : 'bg-[#111418] border-[#262C33] text-[#7A8591] hover:text-[#F4F6F8]'
                        }`}
                      >
                        {yr} Years
                      </button>
                    ))}
                  </div>
                </div>

                {/* Squad Role */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[#7A8591]">
                    Squad Role
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {['Starter', 'Rotation', 'Prospect'].map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setOfferedRole(role)}
                        className={`py-2 rounded-[2px] text-xs font-[var(--font-mono)] font-bold uppercase border transition-colors duration-150 ${
                          offeredRole === role
                            ? 'bg-[#00FF87] border-[#00FF87] text-[#0A0C0E]'
                            : 'bg-[#111418] border-[#262C33] text-[#7A8591] hover:text-[#F4F6F8]'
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
                  className="w-full py-3 px-4 chamfer-sm bg-[#00FF87] hover:bg-[#33FF9F] text-[#0A0C0E] font-[var(--font-display)] text-base font-black uppercase tracking-wider transition-colors duration-150"
                >
                  Present Contract to {player.shortName}
                </button>
              </div>
            )}

            {/* DEAL COMPLETED */}
            {step === 'done' && (
              <div className="py-6 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-[#00FF87] mx-auto" />
                <div>
                  <h3 className="font-[var(--font-display)] text-3xl font-black uppercase tracking-tight text-[#F4F6F8]">
                    Transfer Completed!
                  </h3>
                  <p className="text-sm text-[#7A8591] mt-1">
                    {player.name} joined FC Barcelona for €{agreedCashM.toFixed(1)}M
                    {agreedSwapObj ? ` + ${agreedSwapObj.shortName}` : ''} on a {offeredYears}-year{' '}
                    {offeredRole} deal (€{offeredWageK}K/wk).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 chamfer-sm bg-[#00FF87] hover:bg-[#33FF9F] text-[#0A0C0E] font-[var(--font-display)] text-sm font-black uppercase tracking-wider transition-colors duration-150"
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
                  <h3 className="font-[var(--font-display)] text-3xl font-black uppercase tracking-tight text-[#F4F6F8]">
                    Talks Broken Down
                  </h3>
                  <p className="text-sm text-[#7A8591] mt-1">
                    Negotiations for {player.name} collapsed. No transfer budget was spent, and talks are paused until the next transfer window.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 chamfer-sm border border-[#262C33] bg-[#111418] hover:border-[#37404A] text-[#F4F6F8] font-[var(--font-display)] text-sm font-black uppercase tracking-wider transition-colors duration-150"
                >
                  Close Negotiation Room
                </button>
              </div>
            )}
          </div>

          {/* RIGHT: Negotiation History */}
          <div className="lg:col-span-5 p-6 bg-[#111418] flex flex-col">
            <h3 className="font-[var(--font-display)] text-xl font-black uppercase tracking-tight text-[#F4F6F8] mb-3">
              Negotiation History
            </h3>
            <div className="flex-1 max-h-[380px] overflow-y-auto space-y-2.5 pr-1">
              {history.map((item) => {
                const style =
                  item.sender === 'barca'
                    ? 'bg-[#00FF87]/10 border-[#00FF87]/40 text-[#F4F6F8]'
                    : item.sender === 'club'
                    ? 'bg-[#161A1E] border-[#262C33] text-[#F4F6F8]/90'
                    : item.sender === 'player'
                    ? 'bg-amber-500/10 border-amber-400/40 text-[#F4F6F8]'
                    : 'bg-[#00FF87]/15 border-[#00FF87]/50 text-[#00FF87]';

                return (
                  <div key={item.id} className={`p-3 border text-xs leading-relaxed ${style}`}>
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
