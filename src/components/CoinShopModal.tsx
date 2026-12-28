import React from 'react';
import { Coins, Feather, HeartHandshake, Shield, X } from 'lucide-react';
import {
  COIN_SHIELD_COST,
  CoinPerkId,
  MAX_SHIELD_CHARGES,
  SHOP_PRICES,
} from '../game/types';

interface CoinShopModalProps {
  open: boolean;
  onClose: () => void;
  coinBank: number;
  shieldCharges: number;
  shieldProgress: number;
  speedBoostActive: boolean;
  inLevel: boolean;
  feedback: string | null;
  onBuyPerk: (perk: CoinPerkId) => void;
}

export const CoinShopModal: React.FC<CoinShopModalProps> = ({
  open,
  onClose,
  coinBank,
  shieldCharges,
  shieldProgress,
  speedBoostActive,
  inLevel,
  feedback,
  onBuyPerk,
}) => {
  if (!open) return null;

  const shieldFull = shieldCharges >= MAX_SHIELD_CHARGES;

  const perks: {
    id: CoinPerkId;
    title: string;
    desc: string;
    cost: number;
    icon: React.ReactNode;
    accent: string;
    disabled: boolean;
    badge?: string;
  }[] = [
    {
      id: 'shield',
      title: 'Bouclier doré',
      desc: 'Absorbe 1 piège mortel, pic, bloc ou chute (tous les mondes).',
      cost: SHOP_PRICES.shield,
      icon: <Shield className="w-5 h-5 text-[#92400e]" />,
      accent: 'bg-[#fde047]',
      disabled: coinBank < SHOP_PRICES.shield || shieldFull || !inLevel,
      badge: `${shieldCharges}/${MAX_SHIELD_CHARGES}`,
    },
    {
      id: 'mercy',
      title: 'Pardon (-3 morts)',
      desc: 'Retire 3 morts du compteur du niveau en cours (peut passer en négatif).',
      cost: SHOP_PRICES.mercy,
      icon: <HeartHandshake className="w-5 h-5 text-[#065f46]" />,
      accent: 'bg-[#6ee7b7]',
      disabled: coinBank < SHOP_PRICES.mercy || !inLevel,
    },
    {
      id: 'boost',
      title: 'Boost Plume',
      desc: '+18% de vitesse et meilleur contrôle aérien pour tout le niveau.',
      cost: SHOP_PRICES.boost,
      icon: <Feather className="w-5 h-5 text-[#075985]" />,
      accent: 'bg-[#7dd3fc]',
      disabled: coinBank < SHOP_PRICES.boost || speedBoostActive || !inLevel,
      badge: speedBoostActive ? 'Actif' : undefined,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Boutique des pièces"
      onClick={onClose}
    >
      <div
        className="pixel-panel rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5 text-[#2b2118]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-[#2b2118]/15">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-[#facc15] border-2 border-[#2b2118] flex items-center justify-center">
              <Coins className="w-5 h-5 text-[#92400e]" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-bold leading-tight">
                Boutique d’or
              </h2>
              <p className="text-xs text-[#6b5642]">
                Toutes les {COIN_SHIELD_COST} pièces ramassées = 1 bouclier gratuit !
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la boutique"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-[#f3e8d2] hover:bg-[#e7d6b5] border-2 border-[#2b2118] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Balance + auto-shield meter */}
        <div className="rounded-xl bg-[#fef3c7] border-2 border-[#2b2118] px-4 py-3 mb-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#92400e]">
              Ta banque de pièces
            </div>
            <div
              data-testid="shop-coin-balance"
              className="font-display text-3xl font-bold font-mono-num text-[#2b2118] leading-tight"
            >
              {coinBank}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-bold uppercase text-[#92400e] mb-1">
              Prochain bouclier auto
            </div>
            <div className="w-28 h-3 rounded-full bg-white border-2 border-[#2b2118] overflow-hidden">
              <div
                className="h-full bg-[#f59e0b] transition-[width] duration-200"
                style={{
                  width: `${Math.min(100, Math.round((shieldProgress / COIN_SHIELD_COST) * 100))}%`,
                }}
              />
            </div>
            <div className="text-[11px] font-bold font-mono-num text-[#78350f] mt-0.5">
              {shieldProgress}/{COIN_SHIELD_COST}
            </div>
          </div>
        </div>

        {!inLevel && (
          <div className="mb-3 rounded-xl px-3 py-2 border-2 border-[#0284c7]/40 bg-[#e0f2fe] text-[#0c4a6e] text-xs font-bold">
            Lance un niveau pour équiper tes bonus avec tes pièces !
          </div>
        )}

        {feedback && (
          <div className="mb-3 rounded-xl px-3 py-2 border-2 border-[#16a34a]/50 bg-[#dcfce7] text-[#14532d] text-xs font-bold">
            {feedback}
          </div>
        )}

        <div className="space-y-2.5">
          {perks.map((perk) => (
            <div
              key={perk.id}
              className="rounded-xl bg-[#f3e8d2] border-2 border-[#2b2118]/25 p-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span
                  className={`w-10 h-10 rounded-lg border-2 border-[#2b2118] flex items-center justify-center shrink-0 ${perk.accent}`}
                >
                  {perk.icon}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-base font-bold leading-tight">
                      {perk.title}
                    </span>
                    {perk.badge && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-[#2b2118]/25 text-[#2b2118]">
                        {perk.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#5c4835] leading-snug mt-0.5">
                    {perk.desc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid={`buy-perk-${perk.id}`}
                disabled={perk.disabled}
                onClick={() => onBuyPerk(perk.id)}
                className="arcade-btn px-3 py-2 rounded-lg bg-[#facc15] hover:bg-[#fde047] disabled:opacity-45 disabled:cursor-not-allowed text-[#2b2118] text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Coins className="w-3.5 h-3.5" />
                {perk.cost}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
