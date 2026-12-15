import { useEffect, useState } from 'react'
import { authClient } from '../lib/auth'

type Device = { id: string; label: string; created_at: string; last_seen_at: string }

export function ReaderDevices({ userId, language }: { userId: string; language: 'fr' | 'en' }) {
  const en = language === 'en'
  const [devices, setDevices] = useState<Device[]>([])
  const [busyId, setBusyId] = useState('')
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!authClient) return
      try {
        const { data, error: queryError } = await authClient.from('authorized_devices')
          .select('id,label,created_at,last_seen_at').eq('user_id', userId).eq('is_demo', false)
          .order('last_seen_at', { ascending: false }).limit(10)
        if (queryError) throw queryError
        if (!cancelled) setDevices((data ?? []) as Device[])
      } catch {
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => { cancelled = true }
  }, [userId, reload])

  const revoke = async (device: Device) => {
    if (!authClient) return
    setBusyId(device.id); setMessage('')
    const { error: deleteError } = await authClient.from('authorized_devices').delete().eq('id', device.id).eq('user_id', userId)
    if (deleteError) setMessage(en ? 'This device could not be revoked. Try again.' : 'Cet appareil n’a pas pu être révoqué. Réessayez.')
    else {
      setDevices((current) => current.filter((item) => item.id !== device.id))
      setMessage(en ? 'Device revoked. One slot is available again.' : 'Appareil révoqué. Une place est de nouveau disponible.')
    }
    setBusyId('')
  }

  return <section className="library-block reader-device-block">
    <h2>{en ? 'Authorized devices' : 'Appareils autorisés'}</h2>
    <p className="account-intro">{en ? 'Up to three devices can read your purchases. A device is registered the first time you read purchased content.' : 'Jusqu’à trois appareils peuvent lire vos achats. Un nouvel appareil est enregistré lors de la première lecture payante.'}</p>
    {loading ? <p aria-live="polite">{en ? 'Loading devices…' : 'Chargement des appareils…'}</p>
        : error ? <div className="auth-error" role="alert">{en ? 'Could not load the device list.' : 'La liste des appareils n’a pas pu être chargée.'}<button className="filter-reset" onClick={() => { setError(false); setLoading(true); setReload((value) => value + 1) }}>{en ? 'Try again' : 'Réessayer'}</button></div>
        : devices.length ? <ul>{devices.map((device) => <li key={device.id}><strong>{device.label || (en ? 'Web browser' : 'Navigateur web')}</strong><span>{en ? 'Authorized' : 'Autorisé le'} {new Date(device.created_at).toLocaleDateString(en ? 'en-GB' : 'fr-FR')} · {en ? 'last read' : 'dernière lecture'} {new Date(device.last_seen_at).toLocaleDateString(en ? 'en-GB' : 'fr-FR')}</span><button className="collection-remove" onClick={() => void revoke(device)} disabled={busyId !== ''}>{busyId === device.id ? (en ? 'Revoking…' : 'Révocation…') : (en ? 'Revoke device' : 'Révoquer cet appareil')}</button></li>)}</ul>
          : <div className="auth-notice">{en ? 'No device has been registered for purchased reading yet.' : 'Aucun appareil n’a encore été enregistré pour la lecture payante.'}</div>}
    {message && <p className="auth-message" role="status">{message}</p>}
  </section>
}
