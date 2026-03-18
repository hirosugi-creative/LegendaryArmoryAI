// 画像アップロードとAI武器生成

import { supabase } from './supabase'

/**
 * 画像をStorageにアップロード
 */
export async function uploadImage(
    file: File,
    userId: string
): Promise<{ success: boolean; url?: string; error?: string }> {
    try {
        const fileExt = file.name.split('.').pop()
        const fileName = `${userId}/${Date.now()}.${fileExt}`

        const { data, error } = await supabase.storage
            .from('materials')
            .upload(fileName, file, {
                cacheControl: '3600',
                upsert: false,
            })

        if (error) throw error

        // 公開URLを取得
        const { data: urlData } = supabase.storage
            .from('materials')
            .getPublicUrl(data.path)

        return { success: true, url: urlData.publicUrl }
    } catch (error: any) {
        return { success: false, error: error.message }
    }
}

/**
 * Edge Functionを呼び出してAI武器生成
 */
export async function generateWeaponWithAI(
    imageUrl: string,
    userId: string,
    isBoosted: boolean = false
): Promise<{ success: boolean; weapon?: any; expGain?: number; error?: string }> {
    try {
        const { data, error } = await supabase.functions.invoke('generate-weapon', {
            body: {
                imageUrl,
                userId,
                isBoosted,
            },
        })

        if (error) throw error

        return {
            success: true,
            weapon: data.weapon,
            expGain: data.expGain,
        }
    } catch (error: any) {
        return { success: false, error: error.message }
    }
}
