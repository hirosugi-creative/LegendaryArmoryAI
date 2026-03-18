// 武器生成ロジック (MVP版 - ランダム生成)

export interface Weapon {
    id?: string
    user_id?: string
    name: string
    type: string
    rank: string
    element: string
    atk: number
    description: string
    image_url?: string
    original_image_url?: string
    is_boosted: boolean
    artisan_id: string
    status: string
    created_at?: string
}

// 武器種リスト
const WEAPON_TYPES = [
    '剣', '斧', '槍', '杖', '弓', '短剣', '棍棒', '鎌', '刀', '鞭'
]

// ランクリスト (低→高)
const RANKS = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'Legend']

// 属性リスト
const ELEMENTS = [
    '火', '水', '風', '土', '雷', '氷', '光', '闇', '無', '聖', '魔', '竜'
]

// 職人リスト
const ARTISANS = [
    { id: 'theo', name: 'テオ', specialty: ['棍棒', '短剣'] },
    { id: 'gram', name: 'グラム', specialty: ['剣', '斧'] },
    { id: 'elara', name: 'エララ', specialty: ['杖', '弓'] },
]

// 武器名の接頭辞
const NAME_PREFIXES = [
    '伝説の', '呪われし', '聖なる', '古代の', '魔導の', '炎の', '氷の', '雷の',
    '闇の', '光の', '竜の', '神の', '魔王の', '英雄の', '破壊の', '守護の'
]

// 武器名の接尾辞
const NAME_SUFFIXES = [
    'エクスカリバー', 'グラム', 'ミョルニル', 'ロンギヌス', 'デュランダル',
    'カラドボルグ', 'ティルフィング', 'レーヴァテイン', 'フラガラッハ',
    'ブリューナク', 'ゲイボルグ', 'クラウ・ソラス', 'アロンダイト'
]

/**
 * ランダムに配列から要素を選択
 */
function randomChoice<T>(array: T[]): T {
    return array[Math.floor(Math.random() * array.length)]
}

/**
 * 指定範囲のランダムな整数を生成
 */
function randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min
}

/**
 * ランクに応じたATK値を計算
 */
function calculateATK(rank: string, isBoosted: boolean): number {
    const baseATK: Record<string, [number, number]> = {
        'F': [10, 50],
        'E': [40, 100],
        'D': [90, 200],
        'C': [180, 350],
        'B': [320, 550],
        'A': [500, 800],
        'S': [750, 1200],
        'SS': [1100, 1800],
        'Legend': [1700, 3000]
    }

    const [min, max] = baseATK[rank] || [10, 50]
    const atk = randomInt(min, max)

    return isBoosted ? Math.floor(atk * 1.5) : atk
}

/**
 * ランクをランダムに決定
 */
function determineRank(isBoosted: boolean): string {
    if (isBoosted) {
        // ブースト時はA以上確定
        const boostedRanks = ['A', 'S', 'SS', 'Legend']
        const weights = [50, 30, 15, 5] // 確率重み付け
        const total = weights.reduce((a, b) => a + b, 0)
        const random = Math.random() * total

        let sum = 0
        for (let i = 0; i < boostedRanks.length; i++) {
            sum += weights[i]
            if (random < sum) return boostedRanks[i]
        }
        return 'A'
    } else {
        // 通常時は全ランクから確率的に選択
        const weights = [30, 25, 20, 12, 7, 4, 1.5, 0.4, 0.1]
        const total = weights.reduce((a, b) => a + b, 0)
        const random = Math.random() * total

        let sum = 0
        for (let i = 0; i < RANKS.length; i++) {
            sum += weights[i]
            if (random < sum) return RANKS[i]
        }
        return 'F'
    }
}

/**
 * 武器名を生成
 */
function generateWeaponName(type: string, element: string, rank: string): string {
    const prefix = randomChoice(NAME_PREFIXES)
    const suffix = randomChoice(NAME_SUFFIXES)

    // 高ランクほど豪華な名前に
    if (rank === 'Legend' || rank === 'SS') {
        return `${prefix}${element}${suffix}`
    } else if (rank === 'S' || rank === 'A') {
        return `${element}${suffix}`
    } else {
        return `${type}・${suffix}`
    }
}

/**
 * 武器の説明文を生成
 */
function generateDescription(weapon: Weapon): string {
    const templates = [
        `${weapon.element}属性を宿した${weapon.type}。その力は計り知れない。`,
        `伝説の職人${weapon.artisan_id}が鍛え上げた逸品。`,
        `${weapon.rank}ランクの力を持つ、恐るべき${weapon.type}。`,
        `${weapon.element}の力を纏い、敵を打ち砕く。`,
        `古の時代より伝わる、神秘の${weapon.type}。`
    ]

    return randomChoice(templates)
}

/**
 * ランダムに武器を生成
 */
export function generateRandomWeapon(isBoosted: boolean = false): Weapon {
    const type = randomChoice(WEAPON_TYPES)
    const rank = determineRank(isBoosted)
    const element = randomChoice(ELEMENTS)
    const artisan = randomChoice(ARTISANS)
    const atk = calculateATK(rank, isBoosted)
    const name = generateWeaponName(type, element, rank)

    const weapon: Weapon = {
        name,
        type,
        rank,
        element,
        atk,
        description: '',
        is_boosted: isBoosted,
        artisan_id: artisan.id,
        status: 'active'
    }

    weapon.description = generateDescription(weapon)

    return weapon
}

/**
 * 経験値を計算
 */
export function calculateExpGain(rank: string): number {
    const expTable: Record<string, number> = {
        'F': 20,
        'E': 40,
        'D': 80,
        'C': 150,
        'B': 250,
        'A': 400,
        'S': 600,
        'SS': 900,
        'Legend': 1500
    }

    return expTable[rank] || 20
}

/**
 * レベルアップに必要な経験値を計算
 */
export function calculateRequiredExp(level: number): number {
    return Math.floor(100 * Math.pow(level, 1.5))
}
