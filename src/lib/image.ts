export async function prepareImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('JPG, PNG, WebP 이미지를 선택해 주세요.')
  if (file.size > 10 * 1024 * 1024) throw new Error('10MB 이하의 이미지를 선택해 주세요.')
  let bitmap: ImageBitmap
  try { bitmap = await createImageBitmap(file) } catch { throw new Error('이 이미지를 열 수 없어요. 다른 파일을 선택해 주세요.') }
  try {
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('이미지를 처리하지 못했어요.')
    context.fillStyle = '#eeeee5'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const data = canvas.toDataURL('image/jpeg', 0.82)
    if (data.length > 2 * 1024 * 1024) throw new Error('이미지가 너무 복잡해요. 더 작은 이미지를 선택해 주세요.')
    return data
  } finally { bitmap.close() }
}

export async function prepareSiteIcon(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('아이콘은 JPG, PNG, WebP 파일을 선택해 주세요.')
  if (file.size > 2 * 1024 * 1024) throw new Error('아이콘은 2MB 이하의 이미지를 선택해 주세요.')
  let bitmap: ImageBitmap
  try { bitmap = await createImageBitmap(file) } catch { throw new Error('이 아이콘을 열 수 없어요. 다른 이미지를 선택해 주세요.') }
  try {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 96
    const context = canvas.getContext('2d')
    if (!context) throw new Error('아이콘을 처리하지 못했어요.')
    const scale = 96 / Math.max(bitmap.width, bitmap.height)
    const width = bitmap.width * scale
    const height = bitmap.height * scale
    context.drawImage(bitmap, (96 - width) / 2, (96 - height) / 2, width, height)
    return canvas.toDataURL('image/png')
  } finally { bitmap.close() }
}

export async function prepareThemeImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('JPG, PNG, WebP 이미지를 선택해 주세요.')
  if (file.size > 10 * 1024 * 1024) throw new Error('10MB 이하의 이미지를 선택해 주세요.')
  let bitmap: ImageBitmap
  try { bitmap = await createImageBitmap(file) } catch { throw new Error('이 이미지를 열 수 없어요.') }
  try {
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('이미지를 준비하지 못했어요.')
    context.fillStyle = '#f3ead7'; context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.85, 0.72, 0.58]) {
      const data = canvas.toDataURL('image/jpeg', quality)
      if (data.length <= 1024 * 1024) return data
    }
    throw new Error('저장할 이미지가 너무 커요. 더 작은 이미지를 선택해 주세요.')
  } finally { bitmap.close() }
}
