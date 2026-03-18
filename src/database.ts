// Supabaseデータベース操作関数

import { supabase } from './supabase'
import { type Weapon, calculateExpGain, calculateRequiredExp } from './weaponGenerator'

export { calculateExpGain } from './weaponGenerator'

export interface Profile {
    id: string
    display_name: string | null
    avatar_url: string | null
    level: number
    exp: number
    total_forges: number
    is_premium: boolean
    boost_tickets: number
    max_weapon_slots: number
    created_at: string
}

/**
 * 武器をデータベースに保存
 */
export async function saveWeapon(weapon: Weapon, userId: string): Promise<{ success: boolean; weaponId?: string; error?: string }> {
    try {
        const { data, error } = await supabase
            .from('weapons')
            .insert({
                user_id: userId,
                name: weapon.name,
                type: weapon.type,
                rank: weapon.rank,
                element: weapon.element,
                atk: weapon.atk,
                description: weapon.description,
                is_boosted: weapon.is_boosted,
                artisan_id: weapon.artisan_id,
                status: weapon.status
            })
            .select()
            .single()

        if (error) throw error

        return { success: true, weaponId: data.id }
    } catch (error: any) {
        return { success: false, error: error.message }
    }
}

/**
 * プロフィールを更新 (経験値、鍛造回数)
 */
export async function updateProfileAfterForge(
    userId: string,
    expGain: number
): Promise<{ success: boolean; leveledUp: boolean; newLevel?: number; error?: string }> {
    try {
        // 現在のプロフィールを取得
        const { data: profile, error: fetchError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single()

        if (fetchError) throw fetchError

        const currentExp = profile.exp + expGain
        const currentLevel = profile.level
        let newLevel = currentLevel
        let remainingExp = currentExp

        // レベルアップ判定
        while (remainingExp >= calculateRequiredExp(newLevel)) {
            remainingExp -= calculateRequiredExp(newLevel)
            newLevel++
        }

        const leveledUp = newLevel > currentLevel

        // プロフィール更新
        const { error: updateError } = await supabase
            .from('profiles')
            .update({
                exp: remainingExp,
                level: newLevel,
                total_forges: profile.total_forges + 1
            })
            .eq('id', userId)

        if (updateError) throw updateError

        return { success: true, leveledUp, newLevel }
    } catch (error: any) {
        return { success: false, leveledUp: false, error: error.message }
    }
}

/**
 * プロフィールを作成 (テスト用)
 */
export async function createTestProfile(userId: string, displayName: string): Promise<{ success: boolean; error?: string }> {
    try {
        // 既存のプロフィールをチェック
        const { data: existingProfile } = await supabase
            .from('profiles')
            .select('id')
            .eq('id', userId)
            .single()

        // 既に存在する場合はスキップ
        if (existingProfile) {
            return { success: true }
        }

        // 存在しない場合のみ作成
        const { error } = await supabase
            .from('profiles')
            .insert({
                id: userId,
                display_name: displayName,
                level: 1,
                exp: 0,
                total_forges: 0,
                is_premium: false,
                boost_tickets: 0,
                max_weapon_slots: 10
            })

        if (error) throw error

        return { success: true }
    } catch (error: any) {
        return { success: false, error: error.message }
    }
}

/**
 * プロフィールを取得
 */
export async function getProfile(userId: string): Promise<{ success: boolean; profile?: Profile; error?: string }> {
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single()

        if (error) throw error

        return { success: true, profile: data }
    } catch (error: any) {
        return { success: false, error: error.message }
    }
}

/**
 * ユーザーの武器一覧を取得
 */
export async function getUserWeapons(userId: string): Promise<{ success: boolean; weapons?: Weapon[]; error?: string }> {
    try {
        const { data, error } = await supabase
            .from('weapons')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })

        if (error) throw error

        return { success: true, weapons: data }
    } catch (error: any) {
        return { success: false, error: error.message }
    }
}

