import { useState } from 'react'
import { generateRandomWeapon, calculateExpGain, type Weapon } from './weaponGenerator'
import { saveWeapon, updateProfileAfterForge, createTestProfile } from './database'
import { uploadImage, generateWeaponWithAI } from './aiWeaponGenerator'
import './App.css'

// テスト用の固定ユーザーID (UUID形式)
const TEST_USER_ID = '00000000-0000-0000-0000-000000000001'
const TEST_USER_NAME = '冒険者'

function App() {
  const [isForging, setIsForging] = useState(false)
  const [weapon, setWeapon] = useState<Weapon | null>(null)
  const [message, setMessage] = useState('')
  const [levelUp, setLevelUp] = useState<{ leveled: boolean; newLevel?: number }>({ leveled: false })
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [useAI, setUseAI] = useState(false)

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setSelectedImage(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleForge = async (isBoosted: boolean = false) => {
    setIsForging(true)
    setMessage('鍛造中...')
    setWeapon(null)
    setLevelUp({ leveled: false })

    try {
      // テスト用プロフィールが存在しない場合は作成
      await createTestProfile(TEST_USER_ID, TEST_USER_NAME)

      let generatedWeapon: Weapon
      let expGain: number

      if (useAI && selectedImage) {
        // AI鍛造: 画像をアップロードしてAI生成
        setMessage('画像をアップロード中...')
        const uploadResult = await uploadImage(selectedImage, TEST_USER_ID)

        if (!uploadResult.success || !uploadResult.url) {
          throw new Error(uploadResult.error || '画像のアップロードに失敗しました')
        }

        setMessage('AIが武器を生成中...')
        const aiResult = await generateWeaponWithAI(uploadResult.url, TEST_USER_ID, isBoosted)

        if (!aiResult.success || !aiResult.weapon) {
          throw new Error(aiResult.error || 'AI武器生成に失敗しました')
        }

        generatedWeapon = aiResult.weapon
        expGain = aiResult.expGain || 0

        // 画像選択をリセット
        setSelectedImage(null)
        setImagePreview(null)
      } else {
        // ランダム鍛造
        generatedWeapon = generateRandomWeapon(isBoosted)

        // アニメーション効果のため少し待つ
        await new Promise(resolve => setTimeout(resolve, 1500))

        // データベースに保存
        const saveResult = await saveWeapon(generatedWeapon, TEST_USER_ID)

        if (!saveResult.success) {
          throw new Error(saveResult.error || '武器の保存に失敗しました')
        }

        // 経験値を計算してプロフィールを更新
        expGain = calculateExpGain(generatedWeapon.rank)
        const updateResult = await updateProfileAfterForge(TEST_USER_ID, expGain)

        if (!updateResult.success) {
          throw new Error(updateResult.error || 'プロフィールの更新に失敗しました')
        }

        setLevelUp({ leveled: updateResult.leveledUp, newLevel: updateResult.newLevel })
      }

      setWeapon(generatedWeapon)
      setMessage(`${generatedWeapon.rank}ランクの武器を鍛造しました! (+${expGain} EXP)`)
    } catch (error: any) {
      setMessage(`エラー: ${error.message}`)
    } finally {
      setIsForging(false)
    }
  }

  return (
    <div className="app">
      <h1>⚔️ Legendary Armory AI</h1>
      <p className="subtitle">伝説の武器職人 - MVP版</p>

      <div className="forge-section">
        <h2>🔨 鍛造</h2>

        {/* AI鍛造 / ランダム鍛造 切り替え */}
        <div className="mode-toggle">
          <label>
            <input
              type="checkbox"
              checked={useAI}
              onChange={(e) => setUseAI(e.target.checked)}
            />
            AI鍛造モード (画像から武器を生成)
          </label>
        </div>

        {/* 画像アップロード (AI鍛造モードのみ) */}
        {useAI && (
          <div className="image-upload">
            <label htmlFor="image-input" className="upload-label">
              📷 画像を選択
            </label>
            <input
              id="image-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageSelect}
              style={{ display: 'none' }}
            />
            {imagePreview && (
              <div className="image-preview">
                <img src={imagePreview} alt="Preview" />
              </div>
            )}
          </div>
        )}

        <div className="button-group">
          <button
            onClick={() => handleForge(false)}
            disabled={isForging || (useAI && !selectedImage)}
            className="forge-button normal"
          >
            {isForging ? '鍛造中...' : '通常鍛造'}
          </button>
          <button
            onClick={() => handleForge(true)}
            disabled={isForging || (useAI && !selectedImage)}
            className="forge-button boost"
          >
            {isForging ? '鍛造中...' : 'ブースト鍛造 (A以上確定)'}
          </button>
        </div>
      </div>

      {message && (
        <div className={`message ${weapon ? 'success' : 'info'}`}>
          {message}
        </div>
      )}

      {levelUp.leveled && (
        <div className="level-up">
          🎉 レベルアップ! Lv.{levelUp.newLevel}
        </div>
      )}

      {weapon && (
        <div className="weapon-card">
          <div className={`rank-badge rank-${weapon.rank.toLowerCase()}`}>
            {weapon.rank}
          </div>
          <h3 className="weapon-name">{weapon.name}</h3>
          {weapon.image_url && (
            <div className="weapon-image">
              <img src={weapon.image_url} alt={weapon.name} />
            </div>
          )}
          <div className="weapon-stats">
            <div className="stat">
              <span className="label">種類:</span>
              <span className="value">{weapon.type}</span>
            </div>
            <div className="stat">
              <span className="label">属性:</span>
              <span className="value">{weapon.element}</span>
            </div>
            <div className="stat">
              <span className="label">ATK:</span>
              <span className="value atk">{weapon.atk}</span>
            </div>
            <div className="stat">
              <span className="label">職人:</span>
              <span className="value">{weapon.artisan_id}</span>
            </div>
          </div>
          <p className="weapon-description">{weapon.description}</p>
          {weapon.is_boosted && (
            <div className="boost-badge">⚡ ブースト</div>
          )}
        </div>
      )}

      <div className="info-section">
        <p>💡 このMVP版では、ランダムに武器を生成してデータベースに保存します。</p>
        <p>🔧 将来的にはAI(Gemini)を使って画像から武器を生成します。</p>
      </div>
    </div>
  )
}

export default App
