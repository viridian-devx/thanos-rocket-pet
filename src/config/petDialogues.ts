/**
 * 角色台词库（随机吐槽 & 成对小剧场剧本 & 新技能台词）
 */

export const PET_DIALOGUES = {
  thanosDrag: ["凡人，放肆。", "宇宙的重量，你扛得住？", "别晃，宝石要掉了。"],
  rocketDrag: ["别拎我！", "我不是浣熊！", "松手！我要咬你了！"],
  thanosSnapCharge: ["我即天命。", "打个响指清静一下。", "完美平衡…"],
  thanosEnhancedSnap: ["六宝石满能！化为尘埃吧！", "宇宙级响指——开！"],
  rocketSnapRecover: [
    "喂！你又来！",
    "我差点去见星爵了！",
    "紫薯精你给我等着！",
    "咳咳…我满嘴都是灰！",
  ],
  thanosSlash: [
    "接我一记双刃大刀！",
    "连振金盾牌都劈得碎。",
    "跪下。",
  ],
  rocketShoot: [
    "尝尝我的等离子炮！",
    "Boom！谁还敢叫我浣熊！",
    "瞄准——发射！",
  ],
  thanosEnergyFull: ["六宝石共鸣！随时可打强化响指！"],
  thanosDestroyDone: [
    "已化为尘埃，宇宙清爽多了。",
    "目标已清除，已安全移入回收站。",
  ],
  thanosStealShock: ["手拿开。", "找打？", "离手套远点。"],
  rocketStealRetreat: [
    "这破手套能卖多少钱？",
    "小气鬼！",
    "借我戴两天会死啊！",
    "哼，下次肯定偷到手！",
  ],
  banterMeme: {
    rocketLine: "灭霸的爸爸叫灭建国",
    thanosLine: "扎啤吧",
    warnLine: "……想尝尝双刃大刀？",
  },
  flexCombo: {
    thanosLines: ["看看这六颗宝石，闪不闪？", "宇宙级装备，羡慕吧。"],
    rocketLines: [
      "切，还没我的等离子枪帅！",
      "行吧行吧，勉强给个满分。",
      "借我玩五分钟呗！",
    ],
  },
  rocketClick: [
    "戳什么戳！没见过天才工程师？",
    "再点我真叫格鲁特来捶你！",
    "我不是浣熊！我是火箭！",
    "干嘛，有活干还是有钱赚？",
    "看什么看，手套归我了才怪…",
    "别碰我尾巴！要收费的！",
  ],
} as const;

export function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}
