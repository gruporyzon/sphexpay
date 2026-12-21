import {supabase} from '../../lib/supabase'

export const checkoutMediaTypes = ['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm'] as const
export const checkoutMediaAccept = checkoutMediaTypes.join(',')
export const checkoutImageAccept = checkoutMediaTypes.filter(type=>type.startsWith('image/')).join(',')
// Prévia da Vercel com dados fictícios: o arquivo escolhido fica só no navegador. Some no build do site oficial.
const localPreview = import.meta.env.VITE_SHOWCASE === 'true'
export const safeCheckoutUrl = (value: unknown): string => {
  if (typeof value !== 'string' || value.length > 4096) return ''
  if (localPreview && value.startsWith(`blob:${window.location.origin}/`)) return value
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' && !url.username && !url.password ? url.toString() : ''
  } catch { return '' }
}
export const checkoutPublicUrl = (id:string, origin=window.location.origin) => `${origin}/pay/${encodeURIComponent(id)}`

export async function validateCheckoutMedia(file:File) {
  if (!checkoutMediaTypes.includes(file.type as typeof checkoutMediaTypes[number])) throw new Error('Use JPG, PNG, WebP, GIF, MP4 ou WebM.')
  const video = file.type.startsWith('video/'), gif = file.type === 'image/gif'
  if (!file.size || file.size > (video ? 25 : gif ? 8 : 5)*1024*1024) throw new Error(video ? 'O vídeo pode ter até 25 MB. Comprima-o ou use uma URL HTTPS.' : gif ? 'O GIF pode ter até 8 MB. Um vídeo MP4 fica mais leve e mais nítido.' : 'A imagem pode ter até 5 MB.')
  const bytes = new Uint8Array(await file.slice(0,32).arrayBuffer())
  const text = (start:number,end:number) => String.fromCharCode(...bytes.slice(start,end))
  const valid = file.type==='image/jpeg' ? bytes[0]===255 && bytes[1]===216 && bytes[2]===255
    : file.type==='image/png' ? [137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v)
    : file.type==='image/webp' ? text(0,4)==='RIFF' && text(8,12)==='WEBP'
    : gif ? ['GIF87a','GIF89a'].includes(text(0,6))
    : file.type==='video/mp4' ? text(4,8)==='ftyp'
    : [26,69,223,163].every((v,i)=>bytes[i]===v)
  if (!valid) throw new Error('O conteúdo do arquivo não corresponde ao formato informado.')
  return video ? 'video' : 'image'
}

export async function uploadCheckoutMedia(sellerId:string, checkoutId:string, file:File) {
  const kind = await validateCheckoutMedia(file)
  if (localPreview) return {kind,url:URL.createObjectURL(file)}
  if (!supabase) throw new Error('Armazenamento indisponível. Tente novamente.')
  const extensions:Record<string,string> = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','video/mp4':'mp4','video/webm':'webm'}
  const path = `${sellerId}/${checkoutId}/${crypto.randomUUID()}.${extensions[file.type]}`
  const {error} = await supabase.storage.from('checkout-media').upload(path,file,{upsert:false,contentType:file.type,cacheControl:'31536000'})
  if (error && file.type === 'image/gif' && /mime/i.test(error.message)) throw new Error('O envio de GIF ainda não está liberado. Cole o link HTTPS do GIF ou envie um vídeo MP4.')
  if (error) throw new Error('Não foi possível enviar o arquivo. Confira sua conexão e tente novamente.')
  return {kind,url:supabase.storage.from('checkout-media').getPublicUrl(path).data.publicUrl}
}
