import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { GoogleGenerativeAI, SchemaType } from 'https://esm.sh/@google/generative-ai'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface WeaponGenerationRequest {
    imageUrl: string
    userId: string
    isBoosted: boolean
}

interface WeaponData {
    name: string
    type: string
    element: string
    description: string
}

serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const { imageUrl, userId, isBoosted }: WeaponGenerationRequest = await req.json()

        const apiKey = Deno.env.get('GEMINI_API_KEY')
        if (!apiKey) throw new Error('GEMINI_API_KEY is not set')

        const supabaseUrl = Deno.env.get('SUPABASE_URL')!
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
        const supabase = createClient(supabaseUrl, supabaseKey)

        // 1. 素材画像をURLから直接取得
        const imageResponse = await fetch(imageUrl)
        if (!imageResponse.ok) throw new Error(`画像の取得に失敗: ${imageResponse.status} ${imageResponse.statusText}`)

        const imageBuffer = await imageResponse.arrayBuffer()
        const base64Image = btoa(String.fromCharCode(...new Uint8Array(imageBuffer)))
        const mimeType = imageResponse.headers.get('content-type') || 'image/jpeg'

        // 2. Gemini Vision で武器テキストデータを生成
        const genAI = new GoogleGenerativeAI(apiKey)
        const schema = {
            type: SchemaType.OBJECT,
            properties: {
                name: { type: SchemaType.STRING, description: "武器名(日本語、かっこいい名前)" },
                type: { type: SchemaType.STRING, description: "剣/斧/槍/杖/弓/短剣/棍棒/鎌/刀/鞭のいずれか" },
                element: { type: SchemaType.STRING, description: "火/水/風/土/雷/氷/光/闇/無/聖/魔/竜のいずれか" },
                description: { type: SchemaType.STRING, description: "武器の説明文(1-2文、日本語)" },
            },
            required: ["name", "type", "element", "description"],
        }

        const visionModel = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            generationConfig: { responseMimeType: "application/json", responseSchema: schema },
        })

        const visionResult = await visionModel.generateContent([
            'あなたは伝説の武器職人です。アップロードされた画像の特徴(色、形状、雰囲気)を分析し、それに基づいてファンタジー世界の武器を創造してください。',
            { inlineData: { data: base64Image, mimeType } },
        ])

        const weaponData: WeaponData = JSON.parse(visionResult.response.text())
        console.log('🗡️ Weapon data:', weaponData)

        // 3. ランク・ATK を決定
        const rank = determineRank(isBoosted)
        const atk = calculateATK(rank, isBoosted)
        const artisans = ['テオ', 'グラム', 'エララ']
        const artisanId = artisans[Math.floor(Math.random() * artisans.length)]

        // 4. Imagen 4 で武器画像を生成
        const imagePrompt = buildImagePrompt(weaponData, rank)
        console.log('🎨 Image prompt:', imagePrompt)
        const generatedImageBase64 = await generateWeaponImage(apiKey, imagePrompt)

        // 5. 生成画像を artifacts バケットにアップロード
        const imageFileName = `${userId}/${Date.now()}.png`
        const imageBytes = Uint8Array.from(atob(generatedImageBase64), c => c.charCodeAt(0))
        const { error: uploadError } = await supabase.storage
            .from('artifacts')
            .upload(imageFileName, imageBytes, { contentType: 'image/png', upsert: false })
        if (uploadError) throw new Error(`生成画像の保存に失敗: ${uploadError.message}`)
        const { data: { publicUrl: generatedImageUrl } } = supabase.storage
            .from('artifacts')
            .getPublicUrl(imageFileName)

        // 6. 武器データを DB に保存
        const { data: weapon, error: weaponError } = await supabase
            .from('weapons')
            .insert({
                user_id: userId,
                name: weaponData.name,
                type: weaponData.type,
                rank,
                element: weaponData.element,
                atk,
                description: weaponData.description,
                image_url: generatedImageUrl,
                original_image_url: imageUrl,
                is_boosted: isBoosted,
                artisan_id: artisanId,
                status: 'active',
            })
            .select()
            .single()

        if (weaponError) throw weaponError

        // 7. プロフィール更新 (EXP・レベル)
        const expGain = calculateExpGain(rank)
        const { data: profile } = await supabase
            .from('profiles').select('*').eq('id', userId).single()

        if (profile) {
            let remainingExp = profile.exp + expGain
            let newLevel = profile.level
            while (remainingExp >= calculateRequiredExp(newLevel)) {
                remainingExp -= calculateRequiredExp(newLevel)
                newLevel++
            }
            await supabase.from('profiles')
                .update({ exp: remainingExp, level: newLevel, total_forges: profile.total_forges + 1 })
                .eq('id', userId)
        }

        return new Response(JSON.stringify({ success: true, weapon, expGain }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200,
        })

    } catch (error) {
        console.error('❌ Error:', error)
        return new Response(JSON.stringify({ success: false, error: error.message }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400,
        })
    }
})

// Imagen 4 REST API で画像生成
async function generateWeaponImage(apiKey: string, prompt: string): Promise<string> {
    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:predict?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                instances: [{ prompt }],
                parameters: { sampleCount: 1 },
            }),
        }
    )
    if (!response.ok) {
        const err = await response.text()
        throw new Error(`Imagen API エラー: ${err}`)
    }
    const result = await response.json()
    return result.predictions[0].bytesBase64Encoded
}

// 武器データからイメージプロンプトを生成
function buildImagePrompt(weapon: WeaponData, rank: string): string {
    const rankDescriptions: Record<string, string> = {
        'F': 'rusty worn-out',
        'E': 'old weathered',
        'D': 'ordinary simple',
        'C': 'well-crafted',
        'B': 'finely crafted ornate',
        'A': 'masterwork glowing',
        'S': 'legendary radiant',
        'SS': 'divine blazing powerful aura',
        'Legend': 'mythical overwhelming divine power multicolored aura',
    }

    const elementVisuals: Record<string, string> = {
        '火': 'fire and flames',
        '水': 'water and flowing crystals',
        '風': 'wind swirls',
        '土': 'earth and stone',
        '雷': 'electric lightning sparks',
        '氷': 'ice frost crystals',
        '光': 'holy golden light',
        '闇': 'dark shadow purple mist',
        '聖': 'sacred white divine aura',
        '魔': 'arcane purple magic runes',
        '竜': 'dragon scales fire',
        '無': 'pure silver clean',
    }

    const typeMap: Record<string, string> = {
        '剣': 'sword', '斧': 'axe', '槍': 'spear', '杖': 'staff', '弓': 'bow',
        '短剣': 'dagger', '棍棒': 'mace', '鎌': 'scythe', '刀': 'katana', '鞭': 'whip',
    }

    const weaponTypeEn = typeMap[weapon.type] || weapon.type
    const rankDesc = rankDescriptions[rank] || 'ordinary'
    const elementDesc = elementVisuals[weapon.element] || weapon.element

    return `Fantasy RPG weapon, a single ${rankDesc} ${weaponTypeEn} with ${elementDesc} enchantment, dark dramatic background, studio lighting, highly detailed, concept art style, no text, no characters, no people, centered on black background`
}

// ヘルパー関数
function determineRank(isBoosted: boolean): string {
    const ranks = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'Legend']
    if (isBoosted) {
        const boostedRanks = ['A', 'S', 'SS', 'Legend']
        const weights = [50, 30, 15, 5]
        const total = weights.reduce((a, b) => a + b, 0)
        let sum = 0
        const random = Math.random() * total
        for (let i = 0; i < boostedRanks.length; i++) {
            sum += weights[i]
            if (random < sum) return boostedRanks[i]
        }
        return 'A'
    } else {
        const weights = [30, 25, 20, 12, 7, 4, 1.5, 0.4, 0.1]
        const total = weights.reduce((a, b) => a + b, 0)
        let sum = 0
        const random = Math.random() * total
        for (let i = 0; i < ranks.length; i++) {
            sum += weights[i]
            if (random < sum) return ranks[i]
        }
        return 'F'
    }
}

function calculateATK(rank: string, isBoosted: boolean): number {
    const baseATK: Record<string, [number, number]> = {
        'F': [10, 50], 'E': [40, 100], 'D': [90, 200], 'C': [180, 350],
        'B': [320, 550], 'A': [500, 800], 'S': [750, 1200],
        'SS': [1100, 1800], 'Legend': [1700, 3000],
    }
    const [min, max] = baseATK[rank] || [10, 50]
    const atk = Math.floor(Math.random() * (max - min + 1)) + min
    return isBoosted ? Math.floor(atk * 1.5) : atk
}

function calculateExpGain(rank: string): number {
    const expTable: Record<string, number> = {
        'F': 20, 'E': 40, 'D': 80, 'C': 150, 'B': 250,
        'A': 400, 'S': 600, 'SS': 900, 'Legend': 1500,
    }
    return expTable[rank] || 20
}

function calculateRequiredExp(level: number): number {
    return Math.floor(100 * Math.pow(level, 1.5))
}
