import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Flame,
  Lightbulb,
  RotateCcw,
  Tv,
  Users,
} from 'lucide-react';
import { EFFICIENCY_UPGRADES, HABIT_OPTIONS } from '../data/documentaryData';

const BASE_HOUSEHOLD_KWH_YEAR = 4800; // Realistic annual energy equivalent benchmark for visualization
const KG_CO2_PER_KWH = 0.28;

export const EnergySimulator: React.FC = () => {
  const [thermostatDropC, setThermostatDropC] = useState<number>(0);
  const [selectedHabits, setSelectedHabits] = useState<Record<string, boolean>>({
    lights: false,
    chargers: false,
    fridge: false,
    lid: false,
  });
  const [selectedUpgrades, setSelectedUpgrades] = useState<Record<string, boolean>>({
    led: false,
    appliances: false,
    solar: false,
  });
  const [ashtarakFamilies, setAshtarakFamilies] = useState<number>(250);

  const toggleHabit = (id: string) => {
    setSelectedHabits((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleUpgrade = (id: string) => {
    setSelectedUpgrades((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleReset = () => {
    setThermostatDropC(0);
    setSelectedHabits({
      lights: false,
      chargers: false,
      fridge: false,
      lid: false,
    });
    setSelectedUpgrades({
      led: false,
      appliances: false,
      solar: false,
    });
    setAshtarakFamilies(250);
  };

  const calculation = useMemo(() => {
    // Baseline shares matching Episode 2: 45% heating (40-50%), 18% water (15-20%), 22% major appliances, 15% lighting/standby
    const baseHeating = 45;
    const baseWater = 18;
    const baseAppliances = 22;
    const baseStandbyLighting = 15;

    // Episode 4: 1-2°C lower heating saves 6-10% of heating cost (~4.5% per degree)
    const heatingReductionFactor = thermostatDropC * 0.045;
    const newHeating = Math.max(25, baseHeating * (1 - heatingReductionFactor));

    // Solar water heater covers ~65% of water heating; lid/water habit trims a bit
    const solarActive = selectedUpgrades.solar;
    const lidActive = selectedHabits.lid;
    const newWater = baseWater * (solarActive ? 0.35 : 1) * (lidActive ? 0.92 : 1);

    // Appliances: A+++ upgrade + fridge habit
    const appliancesFactor =
      (selectedUpgrades.appliances ? 0.72 : 1) * (selectedHabits.fridge ? 0.88 : 1);
    const newAppliances = baseAppliances * appliancesFactor;

    // Standby & Lighting: LED upgrade + lights + chargers
    const standbyFactor =
      (selectedUpgrades.led ? 0.65 : 1) *
      (selectedHabits.lights ? 0.75 : 1) *
      (selectedHabits.chargers ? 0.72 : 1);
    const newStandbyLighting = baseStandbyLighting * standbyFactor;

    const totalRemaining = newHeating + newWater + newAppliances + newStandbyLighting;
    const totalSavedPercent = Math.max(0, Math.min(65, 100 - totalRemaining));

    const habitSavingsOnly = HABIT_OPTIONS.reduce(
      (sum, h) => (selectedHabits[h.id] ? sum + h.savingPercent : sum),
      0
    );

    const kwhSavedPerHousehold = Math.round((BASE_HOUSEHOLD_KWH_YEAR * totalSavedPercent) / 100);
    const co2SavedPerHousehold = Math.round(kwhSavedPerHousehold * KG_CO2_PER_KWH);

    const communityKwhSaved = kwhSavedPerHousehold * ashtarakFamilies;
    const communityCo2Kg = co2SavedPerHousehold * ashtarakFamilies;

    return {
      newHeating,
      newWater,
      newAppliances,
      newStandbyLighting,
      totalRemaining,
      totalSavedPercent,
      habitSavingsOnly,
      heatingSavingPct: Math.round(heatingReductionFactor * 100),
      kwhSavedPerHousehold,
      co2SavedPerHousehold,
      communityKwhSaved,
      communityCo2Kg,
    };
  }, [thermostatDropC, selectedHabits, selectedUpgrades, ashtarakFamilies]);

  const activeHabitCount = Object.values(selectedHabits).filter(Boolean).length;
  const activeUpgradeCount = Object.values(selectedUpgrades).filter(Boolean).length;
  const isDefaultState =
    thermostatDropC === 0 && activeHabitCount === 0 && activeUpgradeCount === 0;

  return (
    <section id="simulator" className="scroll-mt-20 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-medium text-emerald-800 tracking-wide">
            02. Ինտերակտիվ կրթական մոդել
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 mt-1">
            Տան էներգածախսի և խնայողության հաշվիչ
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5 max-w-2xl">
            Փորձարկեք վավերագրական ֆիլմի քայլերը իրական ժամանակում և տեսեք, թե ինչպես են վարքագիծն ու
            տեխնիկական ընտրությունը նվազեցնում էներգածախսը Աշտարակում։
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors self-start md:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Վերականգնել սկզբնականը</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Zone: Live Visual Energy Canvas (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between space-y-6">
          {/* Primary Quantitative Outcome Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Ընդհանուր խնայողություն</div>
              <div className="text-2xl sm:text-3xl font-semibold font-mono-tabular text-emerald-800 mt-1">
                {calculation.totalSavedPercent.toFixed(1)}%
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs">
                {calculation.totalSavedPercent > 0 ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span className="text-emerald-800 font-medium">Նվազեցված սպառում</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="text-amber-700 font-medium">Սկզբնական ծախս</span>
                  </>
                )}
              </div>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Տարեկան խնայված էներգիա</div>
              <div className="text-2xl sm:text-3xl font-semibold font-mono-tabular text-slate-900 mt-1">
                {calculation.kwhSavedPerHousehold.toLocaleString('en-US')}{' '}
                <span className="text-sm font-normal text-slate-500">կՎտ·ժ</span>
              </div>
              <div className="text-xs text-slate-500 mt-1">Մեկ տնային տնտեսություն</div>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Ածխածնային հետքի նվազում</div>
              <div className="text-2xl sm:text-3xl font-semibold font-mono-tabular text-slate-900 mt-1">
                {calculation.co2SavedPerHousehold.toLocaleString('en-US')}{' '}
                <span className="text-sm font-normal text-slate-500">կգ CO₂</span>
              </div>
              <div className="text-xs text-slate-500 mt-1">Տարեկան արտանետում</div>
            </div>
          </div>

          {/* Dynamic Stacked Consumption Bar */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="font-semibold text-slate-900">
                Տան էներգասպառման բաշխումը (սկզբնական 100%-ի համեմատ)
              </span>
              <span className="font-mono-tabular text-slate-600">
                Մնացորդային ծախս՝ {calculation.totalRemaining.toFixed(1)}%
              </span>
            </div>

            <div
              className="h-9 w-full rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex"
              role="img"
              aria-label="Տան էներգածախսի բաշխման սանդղակ"
            >
              <div
                className="h-full bg-amber-600 transition-all duration-200 flex items-center justify-center text-[11px] font-mono-tabular font-medium text-white overflow-hidden"
                style={{ width: `${calculation.newHeating}%` }}
                title={`Ջեռուցում և օդորակում՝ ${calculation.newHeating.toFixed(1)}%`}
              >
                {calculation.newHeating >= 12 ? `${Math.round(calculation.newHeating)}%` : ''}
              </div>
              <div
                className="h-full bg-sky-600 transition-all duration-200 flex items-center justify-center text-[11px] font-mono-tabular font-medium text-white overflow-hidden"
                style={{ width: `${calculation.newWater}%` }}
                title={`Ջրի տաքացում՝ ${calculation.newWater.toFixed(1)}%`}
              >
                {calculation.newWater >= 9 ? `${Math.round(calculation.newWater)}%` : ''}
              </div>
              <div
                className="h-full bg-slate-700 transition-all duration-200 flex items-center justify-center text-[11px] font-mono-tabular font-medium text-white overflow-hidden"
                style={{ width: `${calculation.newAppliances}%` }}
                title={`Խոշոր տեխնիկա՝ ${calculation.newAppliances.toFixed(1)}%`}
              >
                {calculation.newAppliances >= 9 ? `${Math.round(calculation.newAppliances)}%` : ''}
              </div>
              <div
                className="h-full bg-rose-600 transition-all duration-200 flex items-center justify-center text-[11px] font-mono-tabular font-medium text-white overflow-hidden"
                style={{ width: `${calculation.newStandbyLighting}%` }}
                title={`Լուսավորություն և սպասման ռեժիմ՝ ${calculation.newStandbyLighting.toFixed(1)}%`}
              >
                {calculation.newStandbyLighting >= 8
                  ? `${Math.round(calculation.newStandbyLighting)}%`
                  : ''}
              </div>
              {calculation.totalSavedPercent > 0 && (
                <div
                  className="h-full bg-emerald-100 border-l border-emerald-400 transition-all duration-200 flex items-center justify-center text-[11px] font-mono-tabular font-semibold text-emerald-900 overflow-hidden"
                  style={{ width: `${calculation.totalSavedPercent}%` }}
                  title={`Խնայված մաս՝ ${calculation.totalSavedPercent.toFixed(1)}%`}
                >
                  {calculation.totalSavedPercent >= 10
                    ? `-${Math.round(calculation.totalSavedPercent)}%`
                    : ''}
                </div>
              )}
            </div>

            {/* Category Breakdown Legend Rows (no pills, clean grid) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-white">
                <div className="flex items-center gap-2.5">
                  <Flame className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-slate-900">Ջեռուցում և օդորակում</div>
                    <div className="text-[11px] text-slate-500">Ֆիլմի տվյալ՝ 40–50%</div>
                  </div>
                </div>
                <div className="text-sm font-mono-tabular font-semibold text-slate-900">
                  {calculation.newHeating.toFixed(1)}%
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-white">
                <div className="flex items-center gap-2.5">
                  <Droplets className="w-4 h-4 text-sky-600 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-slate-900">Ջրի տաքացում</div>
                    <div className="text-[11px] text-slate-500">Ֆիլմի տվյալ՝ 15–20%</div>
                  </div>
                </div>
                <div className="text-sm font-mono-tabular font-semibold text-slate-900">
                  {calculation.newWater.toFixed(1)}%
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-white">
                <div className="flex items-center gap-2.5">
                  <Tv className="w-4 h-4 text-slate-700 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-slate-900">Խոհանոցային և խոշոր տեխնիկա</div>
                    <div className="text-[11px] text-slate-500">Սառնարան, լվացքի մեքենա</div>
                  </div>
                </div>
                <div className="text-sm font-mono-tabular font-semibold text-slate-900">
                  {calculation.newAppliances.toFixed(1)}%
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-white">
                <div className="flex items-center gap-2.5">
                  <Lightbulb className="w-4 h-4 text-rose-600 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-slate-900">Լուսավորություն և սպասման ռեժիմ</div>
                    <div className="text-[11px] text-slate-500">Սովորությունների ազդեցություն</div>
                  </div>
                </div>
                <div className="text-sm font-mono-tabular font-semibold text-slate-900">
                  {calculation.newStandbyLighting.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>

          {/* Ashtarak Community Scale Projection (Episode 5 tie-in) */}
          <div className="p-4 sm:p-5 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="text-sm font-semibold text-slate-900">
                  Աշտարակ համայնքի մասշտաբային ազդեցություն
                </span>
              </div>
              <span className="text-xs font-mono-tabular font-medium text-emerald-800">
                {ashtarakFamilies.toLocaleString('en-US')} ընտանիք
              </span>
            </div>

            <input
              type="range"
              min={10}
              max={2000}
              step={10}
              value={ashtarakFamilies}
              onChange={(e) => setAshtarakFamilies(Number(e.target.value))}
              aria-label="Աշտարակի մասնակից ընտանիքների քանակ"
              className="w-full accent-emerald-700 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
            />

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <div className="text-xs text-slate-500">Համայնքային տարեկան խնայողություն</div>
                <div className="text-lg font-semibold font-mono-tabular text-slate-900">
                  {calculation.communityKwhSaved.toLocaleString('en-US')} կՎտ·ժ
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Կանխված CO₂ արտանետում</div>
                <div className="text-lg font-semibold font-mono-tabular text-emerald-800">
                  {(calculation.communityCo2Kg / 1000).toFixed(1)} տոննա
                </div>
              </div>
            </div>

            {isDefaultState && (
              <p className="text-xs text-slate-500">
                Ընտրեք աջ վահանակի քայլերից մեկը կամ մի քանիսը՝ Աշտարակում տարեկան խնայողությունը հաշվարկելու համար։
              </p>
            )}
          </div>
        </div>

        {/* Right Zone: Controls Deck (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6">
          {/* Thermostat Slider (Episode 4) */}
          <div className="space-y-2.5 pb-5 border-b border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="thermostat-slider" className="text-sm font-semibold text-slate-900">
                Ջեռուցման ջերմաստիճանի իջեցում
              </label>
              <span className="font-mono-tabular text-sm font-semibold text-emerald-800">
                -{thermostatDropC}°C ({calculation.heatingSavingPct}% խնայողություն)
              </span>
            </div>
            <input
              id="thermostat-slider"
              type="range"
              min={0}
              max={3}
              step={0.5}
              value={thermostatDropC}
              onChange={(e) => setThermostatDropC(Number(e.target.value))}
              className="w-full accent-emerald-700 h-2 bg-slate-200 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono-tabular text-slate-500">
              <span>0°C</span>
              <span>-1°C</span>
              <span>-2°C (6–10%)</span>
              <span>-3°C</span>
            </div>
          </div>

          {/* Daily Habits Checkboxes (Episode 3) */}
          <div className="space-y-3 pb-5 border-b border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Առօրյա սովորություններ (Դրվագ 3)
              </h3>
              <span className="text-xs font-mono-tabular text-slate-500">
                +{calculation.habitSavingsOnly.toFixed(0)}% կորուստների կրճատում
              </span>
            </div>

            <div className="space-y-2">
              {HABIT_OPTIONS.map((habit) => {
                const checked = Boolean(selectedHabits[habit.id]);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => toggleHabit(habit.id)}
                    aria-pressed={checked}
                    className={`w-full text-left p-3 rounded-lg border transition-colors flex items-start gap-3 cursor-pointer ${
                      checked
                        ? 'bg-emerald-50 border-emerald-700 text-slate-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        checked
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {checked && <CheckCircle2 className="w-3 h-3" />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-xs sm:text-sm font-medium leading-snug">
                        {habit.label}
                      </span>
                      <span className="block text-[11px] text-slate-500 mt-0.5">{habit.detail}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Energy Efficiency Upgrades (Episode 4) */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Էներգաարդյունավետ ընտրություն (Դրվագ 4)
            </h3>
            <div className="space-y-2">
              {EFFICIENCY_UPGRADES.map((upgrade) => {
                const checked = Boolean(selectedUpgrades[upgrade.id]);
                return (
                  <button
                    key={upgrade.id}
                    type="button"
                    onClick={() => toggleUpgrade(upgrade.id)}
                    aria-pressed={checked}
                    className={`w-full text-left p-3 rounded-lg border transition-colors flex items-start gap-3 cursor-pointer ${
                      checked
                        ? 'bg-emerald-50 border-emerald-700 text-slate-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        checked
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {checked && <CheckCircle2 className="w-3 h-3" />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-xs sm:text-sm font-medium leading-snug">
                        {upgrade.label}
                      </span>
                      <span className="block text-[11px] text-slate-500 mt-0.5">{upgrade.detail}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
