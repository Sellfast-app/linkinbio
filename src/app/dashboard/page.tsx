'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, GripVertical, Globe, MessageCircle, MessageSquare, ShoppingBag, Link2, Loader2, Save, LogOut, ExternalLink } from 'lucide-react';
import { Profile, LinkItem } from '@/lib/types';

type StoreChoice = { id: string; name: string };
type MembershipChoice = { vendorId: string; roleName?: string; stores: StoreChoice[] };
const EMPTY_PROFILE: Profile = { vendorName: '', handle: '', avatarUrl: '', bio: '', links: [] };
const ICON_OPTIONS = [
  { value: 'globe', label: 'Website', icon: Globe },
  { value: 'message-circle', label: 'Web Chat', icon: MessageCircle },
  { value: 'message-square', label: 'WhatsApp', icon: MessageSquare },
  { value: 'shopping_bag', label: 'Shop', icon: ShoppingBag },
  { value: 'link-2', label: 'Custom Link', icon: Link2 },
];

export default function LinkDashboard() {
  const [stores, setStores] = useState<StoreChoice[]>([]);
  const [memberships, setMemberships] = useState<MembershipChoice[]>([]);
  const [vendorId, setVendorId] = useState('');
  const [storeId, setStoreId] = useState('');
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [publicBaseUrl, setPublicBaseUrl] = useState('');

  useEffect(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('linkinbio-stores') || '[]');
      if (Array.isArray(cached)) setStores(cached);
      setStoreId(localStorage.getItem('linkinbio-store-id') || '');
    } catch { localStorage.removeItem('linkinbio-stores'); }
    setReady(true);
  }, []);

  useEffect(() => {
    setPublicBaseUrl(window.location.origin);
  }, []);

  useEffect(() => {
    if (!ready || !storeId) return;
    let active = true;
    setBusy(true);
    fetch(`/api/profile/${encodeURIComponent(storeId)}`, { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Unable to load profile');
        return result.data;
      })
      .then((data) => active && setProfile(data))
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : 'Unable to load profile');
        if (!stores.length) setStoreId('');
      })
      .finally(() => active && setBusy(false));
    return () => { active = false; };
  }, [ready, storeId]);

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, ...(vendorId ? { vendor_id: vendorId } : {}) }),
      });
      const result = await response.json();
      if (response.status === 409 && result.memberships?.length) {
        setMemberships(result.memberships);
        setVendorId(result.memberships[0].vendorId);
        setError(result.message);
        return;
      }
      if (!response.ok) throw new Error(result.message || 'Sign in failed');
      if (!result.stores?.length) throw new Error('This account has no stores to manage.');
      setStores(result.stores);
      localStorage.setItem('linkinbio-stores', JSON.stringify(result.stores));
      setStoreId(result.stores[0].id);
      localStorage.setItem('linkinbio-store-id', result.stores[0].id);
      setPassword(''); setMemberships([]); setVendorId('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Sign in failed');
    } finally { setBusy(false); }
  };

  const updateLink = (id: string, field: keyof LinkItem, value: string | boolean | number) => {
    setProfile((prev) => ({ ...prev, links: prev.links.map((link) => link.id === id ? { ...link, [field]: value } : link) }));
  };
  const addLink = () => setProfile((prev) => ({
    ...prev,
    links: [...prev.links, { id: crypto.randomUUID(), platform: 'New Link', url: '', icon: 'globe', order: prev.links.length, isActive: true }],
  }));
  const removeLink = (id: string) => setProfile((prev) => ({ ...prev, links: prev.links.filter((link) => link.id !== id) }));
  const save = async () => {
    setBusy(true); setError('');
    try {
      const response = await fetch(`/api/profile/${encodeURIComponent(storeId)}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(profile),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Unable to save profile');
      setProfile(result.data);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to save profile'); }
    finally { setBusy(false); }
  };
  const signOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    localStorage.removeItem('linkinbio-stores');
    localStorage.removeItem('linkinbio-store-id');
    setStores([]); setStoreId(''); setProfile(EMPTY_PROFILE);
  };

  if (!ready) return null;
  if (!stores.length) return (
    <main className="min-h-screen bg-gray-50 p-6">
      <form onSubmit={signIn} className="mx-auto mt-16 max-w-sm space-y-5 rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <div><h1 className="text-2xl font-bold text-gray-900">Link-in-Bio</h1><p className="mt-1 text-sm text-gray-500">Sign in with your Swiftree vendor account</p></div>
        <label className="block text-sm text-gray-700">Email<input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2" /></label>
        <label className="block text-sm text-gray-700">Password<input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2" /></label>
        {memberships.length > 0 && <label className="block text-sm text-gray-700">Vendor account<select value={vendorId} onChange={(event) => setVendorId(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2">{memberships.map((membership) => <option key={membership.vendorId} value={membership.vendorId}>{membership.roleName || membership.stores[0]?.name || membership.vendorId}</option>)}</select></label>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Sign in</button>
      </form>
    </main>
  );

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h1 className="text-2xl font-bold text-gray-900">Link-in-Bio</h1><p className="text-sm text-gray-500">Manage the links shown on your Swiftree profile page</p></div>
          <button onClick={signOut} title="Sign out" className="rounded-lg border border-gray-200 bg-white p-2 text-gray-600 hover:bg-gray-50"><LogOut className="h-4 w-4" /></button>
        </div>
        {stores.length > 1 && <label className="block text-sm text-gray-700">Store<select value={storeId} onChange={(event) => { setStoreId(event.target.value); localStorage.setItem('linkinbio-store-id', event.target.value); }} className="ml-3 rounded-lg border border-gray-200 bg-white px-3 py-2">{stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}</select></label>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3">
          <div className="min-w-0"><p className="text-xs font-medium text-gray-500">Public profile</p><p className="mt-1 truncate text-sm text-gray-900">{profile.handle ? `${publicBaseUrl}/${profile.handle}` : 'Set a profile handle and save to publish your page.'}</p></div>
          {profile.handle && <a href={`/${encodeURIComponent(profile.handle)}`} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"><ExternalLink className="h-4 w-4" />View page</a>}
        </div>
        <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <h2 className="mb-4 text-sm font-semibold text-gray-700">Profile</h2>
          <div className="flex items-center gap-4">
            {profile.avatarUrl ? <img src={profile.avatarUrl} alt="Store" className="h-14 w-14 rounded-full object-cover" /> : <div className="h-14 w-14 rounded-full bg-gray-200" />}
            <div className="min-w-0 flex-1 space-y-2">
              <input type="text" value={profile.vendorName} onChange={(e) => setProfile((prev) => ({ ...prev, vendorName: e.target.value }))} className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary" aria-label="Store name" />
              <p className="text-xs text-gray-500">Your public URL is based on your store name and is managed automatically.</p>
              <input type="text" value={profile.bio} onChange={(e) => setProfile((prev) => ({ ...prev, bio: e.target.value }))} className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary" placeholder="Tell customers about your store" aria-label="Profile description" />
            </div>
          </div>
        </div>
        <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold text-gray-700">Links</h2><button onClick={addLink} className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary-secondary"><Plus className="h-3.5 w-3.5" /> Add Link</button></div>
          <div className="space-y-3">
            {profile.links.slice().sort((a, b) => a.order - b.order).map((link) => (
              <div key={link.id} className={`flex flex-wrap items-center gap-3 rounded-lg border p-3 ${link.isActive ? 'border-gray-100 bg-gray-50' : 'border-gray-100 bg-white opacity-60'}`}>
                <GripVertical className="h-4 w-4 text-gray-300" />
                <select value={link.icon} onChange={(e) => updateLink(link.id, 'icon', e.target.value)} disabled={link.id.startsWith('system-')} className="rounded border border-gray-200 px-2 py-1 text-xs disabled:opacity-70" aria-label="Link icon">{ICON_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select>
                <input type="text" value={link.platform} onChange={(e) => updateLink(link.id, 'platform', e.target.value)} disabled={link.id.startsWith('system-')} className="min-w-28 flex-1 rounded border border-gray-200 px-2 py-1 text-xs disabled:bg-white" placeholder="Label" aria-label="Link label" />
                <input type="url" value={link.url} onChange={(e) => updateLink(link.id, 'url', e.target.value)} disabled={link.id.startsWith('system-')} className="min-w-40 flex-1 rounded border border-gray-200 px-2 py-1 text-xs disabled:bg-white" placeholder="https://" aria-label="Link URL" />
                {link.id.startsWith('system-') ? <span className="text-xs text-gray-500">Managed from store settings</span> : <>
                  <label className="flex items-center gap-1 text-xs text-gray-600"><input type="checkbox" checked={link.isActive} onChange={(e) => updateLink(link.id, 'isActive', e.target.checked)} />Active</label>
                  <button onClick={() => removeLink(link.id)} title="Remove link" className="text-gray-400 hover:text-red-500"><Trash2 className="h-4 w-4" /></button>
                </>}
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-end"><button onClick={save} disabled={busy || !storeId} className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save changes</button></div>
      </div>
    </main>
  );
}
