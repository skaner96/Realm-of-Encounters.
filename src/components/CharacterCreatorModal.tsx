import React, { useEffect, useMemo, useState } from 'react';
import { Dices, Footprints, Pause, Sparkles, X } from 'lucide-react';
import NpcAvatarSvg, {
  BEARD_STYLE_OPTIONS,
  BODY_SHAPE_OPTIONS,
  BROW_STYLE_OPTIONS,
  EYE_COLOR_OPTIONS,
  FACE_ACCESSORY_OPTIONS,
  FACE_SHAPE_OPTIONS,
  FACE_STYLE_OPTIONS,
  HAIR_COLOR_OPTIONS,
  HAIR_STYLE_OPTIONS,
  HAT_STYLE_OPTIONS,
  HELD_ITEM_OPTIONS,
  MOUTH_STYLE_OPTIONS,
  OUTFIT_COLOR_OPTIONS,
  OUTFIT_STYLE_OPTIONS,
  SKIN_COLOR_OPTIONS,
  randomizeNpcAppearance,
  sanitizeNpcAppearance,
  type NpcAppearance,
} from './NpcAvatarSvg.tsx';
import { playerAppearanceToSvgAppearance } from '../chibi/npcBridge.ts';
import {
  DEFAULT_APPEARANCE_FEMALE,
  DEFAULT_APPEARANCE_MALE,
  type CharacterAppearance,
  type CharacterGender,
  type CharacterProfession,
} from '../chibi/types.ts';
import { sanitizeCharacterName } from '../services/cloudSave.ts';

type CreatorTab = 'hair' | 'face' | 'outfit';

interface CharacterCreatorModalProps {
  defaultName?: string;
  defaultGender?: CharacterGender;
  defaultAppearance?: CharacterAppearance;
  defaultProfession?: CharacterProfession;
  mode?: 'create' | 'edit';
  onConfirm: (
    name: string,
    gender: CharacterGender,
    appearance: CharacterAppearance,
    profession: CharacterProfession
  ) => Promise<void>;
  onSignOut?: () => void;
  onClose?: () => void;
}

function toCharacterAppearance(svgApp: NpcAppearance): CharacterAppearance {
  const clean = sanitizeNpcAppearance(svgApp);
  return {
    hairStyle: clean.hairStyle,
    hairColor: clean.hairColor,
    faceStyle: clean.faceStyle,
    outfitStyle: clean.outfitStyle,
    outfitColor: clean.outfitColor,
    skinColor: clean.skinColor,
    outfitAccentColor: clean.outfitAccentColor,
    hatStyle: clean.hatStyle,
    heldItem: clean.heldItem,
    faceShape: clean.faceShape,
    browStyle: clean.browStyle,
    mouthStyle: clean.mouthStyle,
    eyeColor: clean.eyeColor,
    faceAccessory: clean.faceAccessory,
    heightPercent: clean.heightPercent,
    bodyShape: clean.bodyShape,
    beardStyle: clean.beardStyle,
    svgAppearance: clean,
  };
}

export const CharacterCreatorModal: React.FC<CharacterCreatorModalProps> = ({
  defaultName = '',
  defaultGender = 'male',
  defaultAppearance,
  defaultProfession = 'adventurer',
  mode = 'create',
  onConfirm,
  onSignOut,
  onClose,
}) => {
  const [name, setName] = useState(() => sanitizeCharacterName(defaultName).slice(0, 20));
  const [gender, setGender] = useState<CharacterGender>(defaultGender);
  const [profession, setProfession] = useState<CharacterProfession>(defaultProfession);
  const [svgApp, setSvgApp] = useState<NpcAppearance>(() =>
    playerAppearanceToSvgAppearance(
      defaultAppearance ??
        (defaultGender === 'female' ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE),
      defaultGender,
      undefined,
      { applyEquipment: false }
    )
  );

  const [activeTab, setActiveTab] = useState<CreatorTab>('hair');
  const [previewWalk, setPreviewWalk] = useState(false);
  const [walkPhase, setWalkPhase] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!previewWalk) {
      setWalkPhase(0);
      return;
    }
    let rafId = 0;
    let last = performance.now();
    let phase = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      phase = (phase + dt * 7.2) % (Math.PI * 2);
      setWalkPhase(phase);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [previewWalk]);

  const cleanName = sanitizeCharacterName(name);
  const isValid = cleanName.length >= 2 && cleanName.length <= 20;

  const updateSvg = (patch: Partial<NpcAppearance>) => {
    setSvgApp((prev) => sanitizeNpcAppearance({ ...prev, ...patch }));
  };

  const handleGenderSwitch = (newGender: CharacterGender) => {
    if (newGender === gender) return;
    setGender(newGender);
    const fb = newGender === 'female' ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE;
    setSvgApp((prev) =>
      sanitizeNpcAppearance({
        ...prev,
        genderAge: newGender,
        hairStyle: fb.hairStyle,
        faceStyle: fb.faceStyle,
        outfitStyle: fb.outfitStyle,
        outfitColor: fb.outfitColor,
        beardStyle: newGender === 'female' ? 'none' : prev.beardStyle,
      })
    );
  };

  const handleRandomize = () => {
    const rnd = randomizeNpcAppearance();
    setSvgApp(
      sanitizeNpcAppearance({
        ...rnd,
        genderAge: gender,
        beardStyle: gender === 'female' ? 'none' : rnd.beardStyle,
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || submitting) {
      setError('Tên nhân vật cần từ 2 đến 20 ký tự.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(cleanName, gender, toCharacterAppearance(svgApp), profession);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể lưu hồ sơ nhân vật. Vui lòng thử lại.'
      );
      setSubmitting(false);
    }
  };

  const selectedLabels = useMemo(
    () => ({
      hair: HAIR_STYLE_OPTIONS.find((o) => o.value === svgApp.hairStyle)?.label ?? '',
      hairColor: HAIR_COLOR_OPTIONS.find((o) => o.color === svgApp.hairColor)?.label ?? 'Tùy chọn',
      skinColor: SKIN_COLOR_OPTIONS.find((o) => o.color === svgApp.skinColor)?.label ?? 'Tùy chọn',
      bodyShape: BODY_SHAPE_OPTIONS.find((o) => o.value === svgApp.bodyShape)?.label ?? '',
      beard: BEARD_STYLE_OPTIONS.find((o) => o.value === svgApp.beardStyle)?.label ?? '',
      faceShape: FACE_SHAPE_OPTIONS.find((o) => o.value === svgApp.faceShape)?.label ?? '',
      faceStyle: FACE_STYLE_OPTIONS.find((o) => o.value === svgApp.faceStyle)?.label ?? '',
      eyeColor: EYE_COLOR_OPTIONS.find((o) => o.color === svgApp.eyeColor)?.label ?? 'Tùy chọn',
      brow: BROW_STYLE_OPTIONS.find((o) => o.value === svgApp.browStyle)?.label ?? '',
      mouth: MOUTH_STYLE_OPTIONS.find((o) => o.value === svgApp.mouthStyle)?.label ?? '',
      accessory:
        FACE_ACCESSORY_OPTIONS.find((o) => o.value === svgApp.faceAccessory)?.label ?? '',
      outfit: OUTFIT_STYLE_OPTIONS.find((o) => o.value === svgApp.outfitStyle)?.label ?? '',
      outfitColor:
        OUTFIT_COLOR_OPTIONS.find((o) => o.color === svgApp.outfitColor)?.label ?? 'Tùy chọn',
      accentColor:
        OUTFIT_COLOR_OPTIONS.find((o) => o.color === svgApp.outfitAccentColor)?.label ?? 'Tùy chọn',
      hat: HAT_STYLE_OPTIONS.find((o) => o.value === svgApp.hatStyle)?.label ?? '',
      held: HELD_ITEM_OPTIONS.find((o) => o.value === svgApp.heldItem)?.label ?? '',
    }),
    [svgApp]
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b10]/92 backdrop-blur-md p-2 sm:p-4">
      <div className="w-full max-w-3xl max-h-[94vh] sm:max-h-[88vh] rounded-2xl border border-slate-700/80 bg-[#121821] shadow-2xl flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="shrink-0 px-3.5 py-2.5 sm:px-5 sm:py-3 border-b border-slate-800 bg-[#0d1218] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <h2 className="text-sm sm:text-base font-bold text-slate-100 tracking-tight truncate">
              {mode === 'edit' ? 'Tượng Nữ Thần · Tùy Chỉnh Chibi 2D' : 'Tạo Nhân Vật · Chibi 2D'}
            </h2>
          </div>
          {mode === 'edit' && onClose && (
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[36px] inline-flex items-center gap-1 text-slate-300 hover:text-white text-xs sm:text-sm font-semibold px-2.5 py-1 rounded-lg hover:bg-white/5 whitespace-nowrap cursor-pointer"
            >
              <X className="w-4 h-4" />
              Đóng
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
          {/* Responsive Body: stacked compact header on mobile, 2-col on desktop */}
          <div className="flex-1 min-h-0 flex flex-col sm:grid sm:grid-cols-[36%_64%] overflow-hidden">
            {/* Preview & Core Identity */}
            <div className="shrink-0 sm:shrink bg-[#0a0f16] border-b sm:border-b-0 sm:border-r border-slate-800/90 p-3 sm:p-4 sm:overflow-y-auto">
              <div className="flex sm:flex-col items-center gap-3 sm:gap-3.5">
                {/* Live Chibi SVG Preview */}
                <div className="flex flex-col items-center shrink-0">
                  <div className="relative w-[104px] h-[132px] sm:w-[168px] sm:h-[212px] rounded-xl border border-amber-500/35 bg-[radial-gradient(circle_at_50%_65%,#1e293b_0%,#090d13_78%)] shadow-[0_0_20px_rgba(0,0,0,0.55)] overflow-hidden flex items-end justify-center p-1.5">
                    <NpcAvatarSvg
                      appearance={svgApp}
                      npcName={cleanName || 'Hiệp Sĩ'}
                      dialogue=""
                      className="w-full h-full"
                      isMoving={previewWalk}
                      walkPhase={walkPhase}
                    />
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/65 text-[11px] font-bold text-amber-300 border border-amber-500/25 leading-none">
                      {gender === 'male' ? '♂' : '♀'}
                    </span>
                  </div>

                  {/* Preview Controls */}
                  <div className="mt-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewWalk((v) => !v)}
                      className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                        previewWalk
                          ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200'
                          : 'border-slate-700 bg-[#141c27] text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {previewWalk ? <Pause className="w-3.5 h-3.5" /> : <Footprints className="w-3.5 h-3.5" />}
                      {previewWalk ? 'Đứng yên' : 'Đi bộ'}
                    </button>
                    <button
                      type="button"
                      onClick={handleRandomize}
                      title="Tạo ngoại hình ngẫu nhiên"
                      className="min-h-[34px] px-2.5 rounded-lg border border-slate-700 bg-[#141c27] text-[11px] font-semibold text-amber-300 hover:border-amber-400/70 hover:bg-amber-500/10 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <Dices className="w-3.5 h-3.5" />
                      Ngẫu nhiên
                    </button>
                  </div>
                </div>

                {/* Name, Gender, Profession */}
                <div className="flex-1 min-w-0 w-full space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-[11px] text-slate-400">
                      <label htmlFor="char-name-input" className="font-semibold text-slate-200">
                        Tên nhân vật
                      </label>
                      <span className="font-mono tabular-nums text-slate-500">
                        {cleanName.length}/20
                      </span>
                    </div>
                    <input
                      id="char-name-input"
                      type="text"
                      maxLength={20}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Nhập tên (2–20 ký tự)..."
                      className="w-full h-10 rounded-lg border border-slate-700 bg-[#121821] px-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400/30"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleGenderSwitch('male')}
                      className={`min-h-[38px] rounded-xl border flex items-center justify-center gap-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        gender === 'male'
                          ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                          : 'border-slate-800 bg-[#121821] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                      }`}
                    >
                      <span className="text-sky-400">♂</span> Nam
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGenderSwitch('female')}
                      className={`min-h-[38px] rounded-xl border flex items-center justify-center gap-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        gender === 'female'
                          ? 'border-pink-400 bg-pink-500/20 text-pink-100'
                          : 'border-slate-800 bg-[#121821] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                      }`}
                    >
                      <span className="text-pink-400">♀</span> Nữ
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => setProfession('adventurer')}
                      className={`min-h-[36px] rounded-lg border px-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        profession === 'adventurer'
                          ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                          : 'border-slate-800 bg-[#121821] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                      }`}
                    >
                      Mạo hiểm
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfession('farmer')}
                      className={`min-h-[36px] rounded-lg border px-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        profession === 'farmer'
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                          : 'border-slate-800 bg-[#121821] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                      }`}
                    >
                      Nông dân
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfession('blacksmith')}
                      className={`min-h-[36px] rounded-lg border px-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        profession === 'blacksmith'
                          ? 'border-orange-400 bg-orange-500/20 text-orange-100'
                          : 'border-slate-800 bg-[#121821] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                      }`}
                    >
                      Thợ rèn
                    </button>
                  </div>

                  {error && (
                    <p className="text-[11px] text-rose-400 leading-tight">{error}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Tabbed Chibi Customization */}
            <div className="flex-1 min-h-0 flex flex-col bg-[#121821] overflow-hidden">
              {/* Tabs */}
              <div className="shrink-0 grid grid-cols-3 border-b border-slate-800 bg-[#0e141c] px-2 pt-2 gap-1">
                {(
                  [
                    { id: 'hair', label: 'Tóc & Dáng' },
                    { id: 'face', label: 'Khuôn mặt' },
                    { id: 'outfit', label: 'Trang phục' },
                  ] as const
                ).map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`min-h-[40px] rounded-t-lg border-x border-t text-xs sm:text-[13px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'border-slate-700 bg-[#121821] text-amber-300'
                          : 'border-transparent bg-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Tab Content */}
              <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-4">
                {activeTab === 'hair' && (
                  <>
                    <OptionGroup label="Kiểu tóc" valueLabel={selectedLabels.hair}>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {HAIR_STYLE_OPTIONS.map((opt) => (
                          <TextOptionButton
                            key={opt.value}
                            active={svgApp.hairStyle === opt.value}
                            label={opt.label}
                            onClick={() => updateSvg({ hairStyle: opt.value })}
                          />
                        ))}
                      </div>
                    </OptionGroup>

                    <OptionGroup label="Màu tóc" valueLabel={selectedLabels.hairColor}>
                      <div className="grid grid-cols-7 gap-1.5">
                        {HAIR_COLOR_OPTIONS.map((opt) => (
                          <ColorSwatchButton
                            key={opt.color}
                            color={opt.color}
                            title={opt.label}
                            active={svgApp.hairColor === opt.color}
                            onClick={() => updateSvg({ hairColor: opt.color })}
                          />
                        ))}
                      </div>
                    </OptionGroup>

                    <OptionGroup label="Màu da" valueLabel={selectedLabels.skinColor}>
                      <div className="grid grid-cols-7 gap-1.5">
                        {SKIN_COLOR_OPTIONS.map((opt) => (
                          <ColorSwatchButton
                            key={opt.color}
                            color={opt.color}
                            title={opt.label}
                            active={svgApp.skinColor === opt.color}
                            onClick={() => updateSvg({ skinColor: opt.color })}
                          />
                        ))}
                      </div>
                    </OptionGroup>

                    <OptionGroup label="Vóc dáng" valueLabel={selectedLabels.bodyShape}>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {BODY_SHAPE_OPTIONS.map((opt) => (
                          <TextOptionButton
                            key={opt.value}
                            active={svgApp.bodyShape === opt.value}
                            label={opt.label}
                            onClick={() => updateSvg({ bodyShape: opt.value })}
                          />
                        ))}
                      </div>
                    </OptionGroup>

                    <OptionGroup
                      label="Chiều cao"
                      valueLabel={`${svgApp.heightPercent}%`}
                      monoValue
                    >
                      <input
                        type="range"
                        min={75}
                        max={125}
                        step={1}
                        value={svgApp.heightPercent}
                        onChange={(e) => updateSvg({ heightPercent: Number(e.target.value) })}
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </OptionGroup>

                    {gender !== 'female' && (
                      <OptionGroup label="Râu" valueLabel={selectedLabels.beard}>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {BEARD_STYLE_OPTIONS.map((opt) => (
                            <TextOptionButton
                              key={opt.value}
                              active={svgApp.beardStyle === opt.value}
                              label={opt.label}
                              onClick={() => updateSvg({ beardStyle: opt.value })}
                            />
                          ))}
                        </div>
                      </OptionGroup>
                    )}
                  </>
                )}

                {activeTab === 'face' && (
                  <>
                    <OptionGroup label="Hình dáng mặt" valueLabel={selectedLabels.faceShape}>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {FACE_SHAPE_OPTIONS.map((opt) => (
                          <TextOptionButton
                            key={opt.value}
                            active={svgApp.faceShape === opt.value}
                            label={opt.label}
                            onClick={() => updateSvg({ faceShape: opt.value })}
                          />
                        ))}
                      </div>
                    </OptionGroup>

                    <OptionGroup label="Đôi mắt & Biểu cảm" valueLabel={selectedLabels.faceStyle}>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {FACE_STYLE_OPTIONS.filter((o) => !o.label.includes('(cũ)')).map((opt) => (
                          <TextOptionButton
                            key={opt.value}
                            active={svgApp.faceStyle === opt.value}
                            label={opt.label}
                            onClick={() => updateSvg({ faceStyle: opt.value })}
                          />
                        ))}
                      </div>
                    </OptionGroup>

                    <OptionGroup label="Màu mắt" valueLabel={selectedLabels.eyeColor}>
                      <div className="grid grid-cols-6 gap-1.5">
                        {EYE_COLOR_OPTIONS.map((opt) => (
                          <ColorSwatchButton
                            key={opt.color}
                            color={opt.color}
                            title={opt.label}
                            active={svgApp.eyeColor === opt.color}
                            onClick={() => updateSvg({ eyeColor: opt.color })}
                          />
                        ))}
                      </div>
                    </OptionGroup>

                    <OptionGroup label="Chân mày" valueLabel={selectedLabels.brow}>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {BROW_STYLE_OPTIONS.map((opt) => (
                          <TextOptionButton
                            key={opt.value}
                            active={svgApp.browStyle === opt.value}
                            label={opt.label}
                            onClick={() => updateSvg({ browStyle: opt.value })}
                          />
                        ))}
                      </div>
                    </OptionGroup>

                    <OptionGroup label="Miệng" valueLabel={selectedLabels.mouth}>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {MOUTH_STYLE_OPTIONS.map((opt) => (
                          <TextOptionButton
                            key={opt.value}
                            active={svgApp.mouthStyle === opt.value}
                            label={opt.label}
                            onClick={() => updateSvg({ mouthStyle: opt.value })}
                          />
                        ))}
                      </div>
                    </OptionGroup>

                    <OptionGroup label="Phụ kiện mặt" valueLabel={selectedLabels.accessory}>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {FACE_ACCESSORY_OPTIONS.map((opt) => (
                          <TextOptionButton
                            key={opt.value}
                            active={svgApp.faceAccessory === opt.value}
                            label={opt.label}
                            onClick={() => updateSvg({ faceAccessory: opt.value })}
                          />
                        ))}
                      </div>
                    </OptionGroup>
                  </>
                )}

                {activeTab === 'outfit' && (
                  <>
                    <OptionGroup label="Trang phục" valueLabel={selectedLabels.outfit}>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {OUTFIT_STYLE_OPTIONS.map((opt) => (
                          <TextOptionButton
                            key={opt.value}
                            active={svgApp.outfitStyle === opt.value}
                            label={opt.label}
                            onClick={() => updateSvg({ outfitStyle: opt.value })}
                          />
                        ))}
                      </div>
                    </OptionGroup>

                    <OptionGroup label="Màu áo chính" valueLabel={selectedLabels.outfitColor}>
                      <div className="grid grid-cols-7 gap-1.5">
                        {OUTFIT_COLOR_OPTIONS.map((opt) => (
                          <ColorSwatchButton
                            key={`main-${opt.color}`}
                            color={opt.color}
                            title={opt.label}
                            active={svgApp.outfitColor === opt.color}
                            onClick={() => updateSvg({ outfitColor: opt.color })}
                          />
                        ))}
                      </div>
                    </OptionGroup>

                    <OptionGroup label="Màu viền nhấn" valueLabel={selectedLabels.accentColor}>
                      <div className="grid grid-cols-7 gap-1.5">
                        {OUTFIT_COLOR_OPTIONS.map((opt) => (
                          <ColorSwatchButton
                            key={`accent-${opt.color}`}
                            color={opt.color}
                            title={opt.label}
                            active={svgApp.outfitAccentColor === opt.color}
                            onClick={() => updateSvg({ outfitAccentColor: opt.color })}
                          />
                        ))}
                      </div>
                    </OptionGroup>

                    <OptionGroup label="Mũ / Phụ kiện đầu" valueLabel={selectedLabels.hat}>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {HAT_STYLE_OPTIONS.map((opt) => (
                          <TextOptionButton
                            key={opt.value}
                            active={svgApp.hatStyle === opt.value}
                            label={opt.label}
                            onClick={() => updateSvg({ hatStyle: opt.value })}
                          />
                        ))}
                      </div>
                    </OptionGroup>

                    <OptionGroup label="Vật phẩm cầm tay" valueLabel={selectedLabels.held}>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {HELD_ITEM_OPTIONS.map((opt) => (
                          <TextOptionButton
                            key={opt.value}
                            active={svgApp.heldItem === opt.value}
                            label={opt.label}
                            onClick={() => updateSvg({ heldItem: opt.value })}
                          />
                        ))}
                      </div>
                    </OptionGroup>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Action Bar */}
          <div className="shrink-0 p-3 sm:p-4 border-t border-slate-800 bg-[#0d1218] flex items-center gap-3">
            {mode === 'edit' ? (
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="min-h-[42px] px-4 rounded-xl border border-slate-700 bg-[#161f28] text-xs sm:text-sm font-semibold text-slate-300 hover:border-slate-500 hover:text-slate-100 whitespace-nowrap transition-colors cursor-pointer"
              >
                Hủy
              </button>
            ) : (
              onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={submitting}
                  className="min-h-[42px] px-3.5 sm:px-4 rounded-xl border border-slate-700 bg-[#161f28] text-xs sm:text-sm font-semibold text-slate-400 hover:border-slate-500 hover:text-slate-200 whitespace-nowrap transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Đổi tài khoản
                </button>
              )
            )}

            <button
              type="submit"
              disabled={!isValid || submitting}
              className="flex-1 min-h-[42px] rounded-xl bg-gradient-to-r from-amber-600 to-rose-600 px-5 text-xs sm:text-sm font-bold text-white shadow-lg hover:from-amber-500 hover:to-rose-500 whitespace-nowrap transition-all disabled:opacity-45 disabled:cursor-not-allowed border border-amber-400/30 cursor-pointer"
            >
              {submitting
                ? 'Đang lưu...'
                : mode === 'edit'
                  ? 'Lưu Ngoại Hình Chibi'
                  : 'Bắt Đầu Phiêu Lưu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

function OptionGroup({
  label,
  valueLabel,
  monoValue = false,
  children,
}: {
  label: string;
  valueLabel?: string;
  monoValue?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-200">{label}</span>
        {valueLabel && (
          <span
            className={`text-[11px] font-medium text-amber-300/90 truncate ${
              monoValue ? 'font-mono tabular-nums' : ''
            }`}
          >
            {valueLabel}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

function TextOptionButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-medium leading-tight text-center transition-colors cursor-pointer ${
        active
          ? 'border-amber-400 bg-amber-500/20 text-amber-100 ring-1 ring-amber-400/40'
          : 'border-slate-700/80 bg-[#18202b] text-slate-300 hover:border-slate-500 hover:text-white'
      }`}
    >
      {label}
    </button>
  );
}

function ColorSwatchButton({
  color,
  title,
  active,
  onClick,
}: {
  color: string;
  title: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`h-9 w-full rounded-lg border flex items-center justify-center transition-transform cursor-pointer ${
        active
          ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/45 scale-105'
          : 'border-slate-700/80 bg-[#18202b] hover:border-slate-500'
      }`}
    >
      <span
        className="w-5 h-5 rounded-full border border-black/45 shadow-inner"
        style={{ backgroundColor: color }}
      />
    </button>
  );
}

export default CharacterCreatorModal;
