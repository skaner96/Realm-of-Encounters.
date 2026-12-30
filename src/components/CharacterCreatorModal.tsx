import React, { useEffect, useRef, useState } from 'react';
import { drawHeroPortraitCanvas } from '../chibi/gear.ts';
import {
  DEFAULT_APPEARANCE_FEMALE,
  DEFAULT_APPEARANCE_MALE,
  type CharacterAppearance,
  type CharacterGender,
  type CharacterProfession,
  type EquipmentItem,
  type EquipSlotKey,
  type FaceStyleId,
  type HairStyleId,
  type OutfitStyleId,
} from '../chibi/types.ts';
import { sanitizeCharacterName } from '../services/cloudSave.ts';

const EMPTY_EQUIP: Record<EquipSlotKey, EquipmentItem | null> = {
  leftHand: null,
  rightHand: null,
  armor: null,
  helmet: null,
  cape: null,
  ring: null,
};

const HAIR_STYLES: { id: HairStyleId; label: string; icon: string }[] = [
  { id: 'classic', label: 'Cổ Điển', icon: '✦' },
  { id: 'ponytail', label: 'Đuôi Ngựa', icon: '彡' },
  { id: 'long', label: 'Tóc Dài', icon: '〰' },
  { id: 'spiky', label: 'Gai Nhọn', icon: '▲' },
  { id: 'bun', label: 'Búi Tóc', icon: '●' },
];

const HAIR_COLORS: { color: string; label: string }[] = [
  { color: '#1f1726', label: 'Đen Tuyền' },
  { color: '#e2e8f0', label: 'Bạc Tuyết' },
  { color: '#dc2626', label: 'Huyết Sắc' },
  { color: '#eab308', label: 'Vàng Kim' },
  { color: '#8b5cf6', label: 'Lam Tím' },
];

const FACE_STYLES: { id: FaceStyleId; label: string; eyeColor: string }[] = [
  { id: 'resolute', label: 'Quyết Tâm', eyeColor: '#ef4444' },
  { id: 'calm', label: 'Điềm Tĩnh', eyeColor: '#38bdf8' },
  { id: 'sharp', label: 'Sắc Sảo', eyeColor: '#f59e0b' },
  { id: 'mystic', label: 'Thần Bí', eyeColor: '#c084fc' },
  { id: 'fierce', label: 'Dũng Mãnh', eyeColor: '#10b981' },
];

const OUTFIT_STYLES: { id: OutfitStyleId; label: string; tag: string }[] = [
  { id: 'novice', label: 'Tân Thủ', tag: 'Áo thun' },
  { id: 'wanderer', label: 'Lữ Khách', tag: 'Vạt chéo' },
  { id: 'ronin', label: 'Võ Phục', tag: 'Đai thắt' },
  { id: 'hunter', label: 'Thợ Săn', tag: 'Giáp da' },
  { id: 'noble', label: 'Quý Tộc', tag: 'Lễ phục' },
];

const OUTFIT_COLORS: { color: string; label: string }[] = [
  { color: '#ffffff', label: 'Trắng Bạc' },
  { color: '#1e293b', label: 'Đen Dạ' },
  { color: '#e11d48', label: 'Đỏ Thắm' },
  { color: '#2563eb', label: 'Lam Chàm' },
  { color: '#059669', label: 'Lục Bảo' },
];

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
  const [appearance, setAppearance] = useState<CharacterAppearance>(() => {
    if (defaultAppearance) return { ...defaultAppearance };
    return defaultGender === 'female' ? { ...DEFAULT_APPEARANCE_FEMALE } : { ...DEFAULT_APPEARANCE_MALE };
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live real-time canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let rafId = 0;
    const start = performance.now();
    const render = (now: number) => {
      const elapsed = (now - start) / 1000;
      drawHeroPortraitCanvas(canvas, EMPTY_EQUIP, elapsed, gender, appearance);
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [gender, appearance]);

  const cleanName = sanitizeCharacterName(name);
  const isValid = cleanName.length >= 2 && cleanName.length <= 20;

  const handleGenderSwitch = (newGender: CharacterGender) => {
    if (newGender === gender) return;
    setGender(newGender);
    setAppearance((prev) => ({
      ...prev,
      hairStyle:
        newGender === 'female' && prev.hairStyle === 'classic'
          ? 'ponytail'
          : newGender === 'male' && prev.hairStyle === 'ponytail'
          ? 'classic'
          : prev.hairStyle,
    }));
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
      await onConfirm(cleanName, gender, appearance, profession);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu hồ sơ nhân vật. Vui lòng thử lại.');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b10]/92 backdrop-blur-md p-2 sm:p-4">
      {/* Outer Card with strict max-h to avoid overflowing mobile screen */}
      <div className="w-full max-w-xl max-h-[90vh] sm:max-h-[86vh] rounded-2xl border border-slate-700/80 bg-[#121821] shadow-2xl flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="shrink-0 px-3.5 py-2 sm:px-5 sm:py-3 border-b border-slate-800 bg-[#0d1218] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-amber-400 text-sm">⚔</span>
            <h2 className="text-sm sm:text-base font-bold text-slate-100 tracking-tight">
              {mode === 'edit' ? 'Tượng Nữ Thần · Đổi Ngoại Hình' : 'Tạo Nhân Vật'}
            </h2>
          </div>
          {mode === 'edit' && onClose && (
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[36px] text-slate-400 hover:text-slate-200 text-xs sm:text-sm font-semibold px-2.5 py-1 rounded-lg hover:bg-white/5 cursor-pointer"
            >
              ✕ Đóng
            </button>
          )}
        </div>

        {/* 2-Column Body: 40% Left (Preview & Name & Gender) | 60% Right (Scrollable Customization Grid) */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 grid grid-cols-[40%_60%] overflow-hidden">
            {/* Left Column (40%): Live Preview, Name input, Gender switch */}
            <div className="flex flex-col items-center justify-between bg-[#0a0f16] border-r border-slate-800/90 p-2 sm:p-4 gap-2 overflow-y-auto">
              {/* Canvas Preview */}
              <div className="w-full flex flex-col items-center">
                <div className="relative rounded-xl overflow-hidden border border-amber-500/30 bg-[#090d13] shadow-[0_0_12px_rgba(0,0,0,0.6)]">
                  <canvas
                    ref={canvasRef}
                    width={180}
                    height={192}
                    className="block w-[112px] h-[120px] sm:w-[150px] sm:h-[160px]"
                  />
                  <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/65 text-[10px] font-mono text-amber-300 border border-amber-500/25">
                    {gender === 'male' ? '♂' : '♀'}
                  </div>
                </div>

                {/* Live Name label */}
                <p className="mt-1.5 font-bold text-xs sm:text-sm text-slate-100 text-center truncate w-full px-1">
                  {cleanName || 'Chưa đặt tên'}
                </p>
              </div>

              {/* Character Name Input */}
              <div className="w-full space-y-1">
                <div className="flex justify-between items-center text-[10px] sm:text-xs text-slate-400">
                  <label htmlFor="char-name-input" className="font-medium text-slate-300 truncate">
                    Tên (2–20)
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
                  placeholder="Nhập tên..."
                  className="w-full h-10 rounded-lg border border-slate-700 bg-[#121821] px-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-600 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400/30"
                />
              </div>

              {/* Gender Switch Buttons (2 compact buttons with ♂ & ♀) */}
              <div className="w-full space-y-1">
                <span className="block text-[10px] sm:text-xs text-slate-400 font-medium">Giới tính</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleGenderSwitch('male')}
                    className={`min-h-[44px] rounded-xl border flex items-center justify-center gap-1 text-xs font-bold transition-all cursor-pointer ${
                      gender === 'male'
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40 shadow-[0_0_8px_rgba(56,189,248,0.25)]'
                        : 'border-slate-800 bg-[#121821] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    <span className="text-sm font-extrabold text-sky-400">♂</span>
                    <span>Nam</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenderSwitch('female')}
                    className={`min-h-[44px] rounded-xl border flex items-center justify-center gap-1 text-xs font-bold transition-all cursor-pointer ${
                      gender === 'female'
                        ? 'border-pink-400 bg-pink-500/20 text-pink-200 ring-1 ring-pink-400/40 shadow-[0_0_8px_rgba(244,114,182,0.25)]'
                        : 'border-slate-800 bg-[#121821] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    <span className="text-sm font-extrabold text-pink-400">♀</span>
                    <span>Nữ</span>
                  </button>
                </div>
              </div>

              {/* Profession Switch Buttons */}
              <div className="w-full space-y-1">
                <span className="block text-[10px] sm:text-xs text-slate-400 font-medium">Nghề nghiệp</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setProfession('adventurer')}
                    className={`col-span-2 min-h-[38px] rounded-xl border px-2 flex items-center justify-center text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                      profession === 'adventurer'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                        : 'border-slate-800 bg-[#121821] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    <span>Mạo Hiểm Giả</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfession('farmer')}
                    className={`min-h-[38px] rounded-xl border px-1.5 flex items-center justify-center text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                      profession === 'farmer'
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                        : 'border-slate-800 bg-[#121821] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    <span>Nông Dân</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfession('blacksmith')}
                    className={`min-h-[38px] rounded-xl border px-1.5 flex items-center justify-center text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                      profession === 'blacksmith'
                        ? 'border-orange-400 bg-orange-500/20 text-orange-200 ring-1 ring-orange-400/40'
                        : 'border-slate-800 bg-[#121821] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    <span>Thợ Rèn</span>
                  </button>
                </div>
              </div>

              {/* Error notice if any */}
              {error && (
                <p className="w-full text-[10px] text-rose-400 text-center leading-tight">
                  {error}
                </p>
              )}
            </div>

            {/* Right Column (60%): Vertical Scroll Area with 5 Inventory Grid Sections */}
            <div className="flex flex-col p-2 sm:p-4 overflow-y-auto space-y-3.5 bg-[#121821]">
              {/* Section 1: Kiểu tóc */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1">
                    <span className="text-amber-400 text-[11px]">✦</span> Kiểu Tóc
                  </span>
                  <span className="text-[11px] text-amber-400/90 font-medium">
                    {HAIR_STYLES.find((h) => h.id === appearance.hairStyle)?.label}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {HAIR_STYLES.map((style) => {
                    const isSelected = appearance.hairStyle === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setAppearance((prev) => ({ ...prev, hairStyle: style.id }))}
                        title={style.label}
                        className={`h-11 min-w-[42px] rounded-xl border flex flex-col items-center justify-center p-1 transition-all ${
                          isSelected
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200 ring-2 ring-amber-400/40 shadow-[0_0_8px_rgba(251,191,36,0.35)]'
                            : 'border-slate-700/80 bg-[#18202b] text-slate-400 hover:border-slate-500 hover:text-slate-200'
                        }`}
                      >
                        <span className="text-xs font-bold leading-none">{style.icon}</span>
                        <span className="text-[9px] mt-0.5 font-medium leading-none truncate max-w-full">
                          {style.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: Màu tóc */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1">
                    <span className="text-amber-400 text-[11px]">🎨</span> Màu Tóc
                  </span>
                  <span className="text-[11px] text-slate-300 font-medium">
                    {HAIR_COLORS.find((c) => c.color === appearance.hairColor)?.label || 'Tùy chọn'}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {HAIR_COLORS.map((hc) => {
                    const isSelected = appearance.hairColor === hc.color;
                    return (
                      <button
                        key={hc.color}
                        type="button"
                        onClick={() => setAppearance((prev) => ({ ...prev, hairColor: hc.color }))}
                        title={hc.label}
                        className={`h-11 min-w-[42px] rounded-xl border flex flex-col items-center justify-center p-1 transition-all ${
                          isSelected
                            ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/40 shadow-[0_0_8px_rgba(251,191,36,0.35)]'
                            : 'border-slate-700/80 bg-[#18202b] hover:border-slate-500'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-black/40 shadow-inner"
                          style={{ backgroundColor: hc.color }}
                        />
                        <span className="text-[8.5px] mt-1 text-slate-300 font-medium leading-none truncate max-w-full">
                          {hc.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 3: Nét mặt & Thần thái */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1">
                    <span className="text-amber-400 text-[11px]">👁</span> Nét Mặt & Ánh Mắt
                  </span>
                  <span className="text-[11px] text-amber-400/90 font-medium">
                    {FACE_STYLES.find((f) => f.id === appearance.faceStyle)?.label}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {FACE_STYLES.map((face) => {
                    const isSelected = appearance.faceStyle === face.id;
                    return (
                      <button
                        key={face.id}
                        type="button"
                        onClick={() => setAppearance((prev) => ({ ...prev, faceStyle: face.id }))}
                        title={face.label}
                        className={`h-11 min-w-[42px] rounded-xl border flex flex-col items-center justify-center p-1 transition-all ${
                          isSelected
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200 ring-2 ring-amber-400/40 shadow-[0_0_8px_rgba(251,191,36,0.35)]'
                            : 'border-slate-700/80 bg-[#18202b] text-slate-400 hover:border-slate-500 hover:text-slate-200'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/50 shadow-inner flex items-center justify-center"
                          style={{ backgroundColor: face.eyeColor }}
                        >
                          <span className="w-1 h-1 rounded-full bg-white opacity-80" />
                        </span>
                        <span className="text-[8.5px] mt-1 font-medium leading-none truncate max-w-full">
                          {face.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 4: Quần áo */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1">
                    <span className="text-amber-400 text-[11px]">🥋</span> Kiểu Quần Áo
                  </span>
                  <span className="text-[11px] text-amber-400/90 font-medium">
                    {OUTFIT_STYLES.find((o) => o.id === appearance.outfitStyle)?.label}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {OUTFIT_STYLES.map((outfit) => {
                    const isSelected = appearance.outfitStyle === outfit.id;
                    return (
                      <button
                        key={outfit.id}
                        type="button"
                        onClick={() => setAppearance((prev) => ({ ...prev, outfitStyle: outfit.id }))}
                        title={outfit.label}
                        className={`h-11 min-w-[42px] rounded-xl border flex flex-col items-center justify-center p-1 transition-all ${
                          isSelected
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200 ring-2 ring-amber-400/40 shadow-[0_0_8px_rgba(251,191,36,0.35)]'
                            : 'border-slate-700/80 bg-[#18202b] text-slate-400 hover:border-slate-500 hover:text-slate-200'
                        }`}
                      >
                        <span className="text-xs font-bold leading-none">⚔</span>
                        <span className="text-[8.5px] mt-1 font-medium leading-none truncate max-w-full">
                          {outfit.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 5: Màu trang phục */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1">
                    <span className="text-amber-400 text-[11px]">🛡</span> Màu Trang Phục
                  </span>
                  <span className="text-[11px] text-slate-300 font-medium">
                    {OUTFIT_COLORS.find((oc) => oc.color === appearance.outfitColor)?.label || 'Tùy chọn'}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {OUTFIT_COLORS.map((oc) => {
                    const isSelected = appearance.outfitColor === oc.color;
                    return (
                      <button
                        key={oc.color}
                        type="button"
                        onClick={() => setAppearance((prev) => ({ ...prev, outfitColor: oc.color }))}
                        title={oc.label}
                        className={`h-11 min-w-[42px] rounded-xl border flex flex-col items-center justify-center p-1 transition-all ${
                          isSelected
                            ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/40 shadow-[0_0_8px_rgba(251,191,36,0.35)]'
                            : 'border-slate-700/80 bg-[#18202b] hover:border-slate-500'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-black/40 shadow-inner"
                          style={{ backgroundColor: oc.color }}
                        />
                        <span className="text-[8.5px] mt-1 text-slate-300 font-medium leading-none truncate max-w-full">
                          {oc.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Action Bar (Fixed, never clipped!) */}
          <div className="shrink-0 p-3 sm:p-4 border-t border-slate-800 bg-[#0d1218] flex items-center gap-3">
            {mode === 'edit' ? (
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="min-h-[44px] px-4 rounded-xl border border-slate-700 bg-[#161f28] text-xs sm:text-sm font-semibold text-slate-300 hover:border-slate-500 hover:text-slate-100 whitespace-nowrap transition-colors"
              >
                Hủy
              </button>
            ) : (
              onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={submitting}
                  className="min-h-[44px] px-3.5 sm:px-4 rounded-xl border border-slate-700 bg-[#161f28] text-xs sm:text-sm font-semibold text-slate-400 hover:border-slate-500 hover:text-slate-200 whitespace-nowrap transition-colors disabled:opacity-50"
                >
                  Đổi tài khoản
                </button>
              )
            )}

            <button
              type="submit"
              disabled={!isValid || submitting}
              className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-600 to-rose-600 px-5 text-xs sm:text-sm font-bold text-white shadow-lg hover:from-amber-500 hover:to-rose-500 whitespace-nowrap transition-all disabled:opacity-45 disabled:cursor-not-allowed border border-amber-400/30"
            >
              {submitting
                ? 'Đang lưu...'
                : mode === 'edit'
                ? 'Lưu Ngoại Hình'
                : 'Bắt Đầu Phiêu Lưu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
