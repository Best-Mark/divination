// 档位配色唯一真相源：吉=绿 / 中=琥珀 / 凶=红棕
// 网页端按来源输出「上吉／大吉／中吉／凶」，小程序保留审核口径「偏吉／偏中／偏弱」；
// 两套文案共用同一套配色映射，保证两种来源下颜色一致
export const TIER_MAP = {
  偏吉: 'ok', 偏中: 'mid', 偏弱: 'weak',
  上吉: 'ok', 大吉: 'ok', 中吉: 'mid', 凶: 'weak',
};

export function tierClass(tier) {
  return TIER_MAP[tier] || 'mid';
}
