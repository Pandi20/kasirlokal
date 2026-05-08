import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Shield, User, ArrowRight, Plus, LogIn } from 'lucide-react';
import { db, hashPassword } from '@/lib/db';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export default function AccountSelection() {
  const users = useLiveQuery(() => db.users.toArray());
  const { login } = useAuth();
  const [ownerName, setOwnerName] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [loginPasswords, setLoginPasswords] = useState<Record<number, string>>({});
  const [loggingIn, setLoggingIn] = useState<number | null>(null);

  const createOwnerAccount = async () => {
    if (!ownerName.trim() || !ownerPassword.trim()) {
      toast.error('Masukkan nama dan password pemilik');
      return;
    }

    setCreating(true);
    try {
      const passwordHash = await hashPassword(ownerPassword);
      const id = await db.users.add({
        name: ownerName.trim(),
        role: 'owner',
        passwordHash,
        createdAt: new Date(),
      });
      const success = await login(id as number, ownerPassword);
      if (success) {
        toast.success('Akun Owner berhasil dibuat');
      } else {
        toast.error('Gagal login setelah membuat akun');
      }
    } catch {
      toast.error('Gagal membuat akun');
    } finally {
      setCreating(false);
    }
  };

  const handleLogin = async (id: number) => {
    const password = loginPasswords[id] || '';
    if (!password.trim()) {
      toast.error('Masukkan password');
      return;
    }
    setLoggingIn(id);
    try {
      const success = await login(id, password);
      if (success) {
        toast.success('Berhasil masuk');
        setLoginPasswords(prev => ({ ...prev, [id]: '' }));
      } else {
        toast.error('Password salah');
      }
    } catch {
      toast.error('Gagal masuk');
    } finally {
      setLoggingIn(null);
    }
  };

  if (users === undefined) return null;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-background">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/10 text-primary">
            <Shield className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold">Pilih Akun</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Login sebagai owner atau kasir. Hanya owner yang dapat membuka pengaturan.
          </p>
        </div>

        {users.length === 0 ? (
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Buat Akun Owner</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="ownerName">Nama Owner</Label>
                <Input
                  id="ownerName"
                  className="h-12"
                  placeholder="Contoh: Budi"
                  value={ownerName}
                  onChange={e => setOwnerName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ownerPassword">Password</Label>
                <Input
                  id="ownerPassword"
                  type="password"
                  className="h-12"
                  placeholder="Masukkan password"
                  value={ownerPassword}
                  onChange={e => setOwnerPassword(e.target.value)}
                />
              </div>
              <Button className="w-full" onClick={createOwnerAccount} disabled={creating}>
                {creating ? 'Membuat...' : 'Buat Owner'}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            <div className="space-y-2">
              <p className="text-sm font-semibold">Akun tersedia</p>
              <p className="text-xs text-muted-foreground">Pilih salah satu akun untuk melanjutkan.</p>
            </div>
            <div className="space-y-3">
              {users.map(user => (
                <Card key={user.id} className="border-0 shadow-sm">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <User className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-semibold">{user.name}</p>
                        <p className="text-xs text-muted-foreground uppercase">{user.role === 'owner' ? 'Owner' : 'Kasir'}</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`password-${user.id}`}>Password</Label>
                      <Input
                        id={`password-${user.id}`}
                        type="password"
                        className="h-10"
                        placeholder="Masukkan password"
                        value={loginPasswords[user.id!] || ''}
                        onChange={e => setLoginPasswords(prev => ({ ...prev, [user.id!]: e.target.value }))}
                        onKeyDown={e => e.key === 'Enter' && handleLogin(user.id!)}
                      />
                    </div>
                    <Button
                      className="w-full"
                      size="sm"
                      onClick={() => handleLogin(user.id!)}
                      disabled={loggingIn === user.id || !(loginPasswords[user.id!] || '').trim()}
                    >
                      {loggingIn === user.id ? 'Masuk...' : 'Masuk'}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="rounded-3xl border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
              <p className="font-semibold">Belum ada akun owner?</p>
              <p>Hapus semua akun dari Pengaturan jika perlu membuat ulang.</p>
            </div>
          </div>
        )}

        <div className="rounded-3xl border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2 mb-2">
            <ArrowRight className="w-4 h-4" />
            <span className="font-semibold">Catatan</span>
          </div>
          <p className="text-xs">Owner dapat menambah akun kasir di halaman Pengaturan setelah login.</p>
        </div>
      </div>
    </div>
  );
}
