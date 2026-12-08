const STORAGE_KEY = 'cleanflow_erp_db_v3';
    const SESSION_KEY = 'cleanflow_erp_session_v3';

    const rp = n => 'Rp' + Math.round(n).toLocaleString('id-ID');
    const today = () => new Date().toISOString().slice(0, 10);
    const STAT = ['Diterima', 'Dicuci', 'Disetrika', 'Siap', 'Selesai'];
    const STAT_COLORS = ['#3b82f6', '#eab308', '#a855f7', '#10b981', '#94a3b8'];

    // Hak akses modul per peran (Hanya Owner & Kasir)
    const ROLE_ACCESS = {
      Owner: ['dash', 'jual', 'crm', 'inv', 'beli', 'keu', 'sdm', 'usr'],
      Kasir: ['dash', 'jual', 'crm']
    };

    const ALL_MENU = [
      ['dash', 'Dashboard'],
      ['jual', 'Penjualan'],
      ['crm', 'Pelanggan (CRM)'],
      ['inv', 'Inventori'],
      ['beli', 'Pembelian'],
      ['keu', 'Keuangan'],
      ['sdm', 'SDM & Gaji'],
      ['usr', 'Pengguna & Akses']
    ];

    function seedDatabase() {
      return {
        users: [
          { id: 1, username: 'owner', password: 'Owner#2026', nama_lengkap: 'Pak Hendra (Pemilik)', role: 'Owner' },
          { id: 2, username: 'kasir', password: 'Kasir#2026', nama_lengkap: 'Rina (Kasir)', role: 'Kasir' }
        ],
        serv: {
          'Cuci Kiloan': 7000,
          'Cuci + Setrika': 9000,
          'Setrika Saja': 5000,
          'Bed Cover': 35000,
          'Express (6 jam)': 14000
        },
        cust: [
          { id: 1, nama: 'Budi Santoso', hp: '0812-1111-2222', poin: 42 },
          { id: 2, nama: 'Siti Aminah', hp: '0813-3333-4444', poin: 15 },
          { id: 3, nama: 'Kost Mawar', hp: '0857-5555-6666', poin: 120 }
        ],
        orders: [
          { id: 1001, cust: 1, layanan: 'Cuci + Setrika', kg: 5, status: 'Selesai', tgl: today(), bayar: 1 },
          { id: 1002, cust: 3, layanan: 'Cuci Kiloan', kg: 12, status: 'Dicuci', tgl: today(), bayar: 0 },
          { id: 1003, cust: 2, layanan: 'Bed Cover', kg: 2, status: 'Siap', tgl: today(), bayar: 1 }
        ],
        stock: [
          { id: 1, nama: 'Deterjen (kg)', qty: 18, min: 10, harga: 22000 },
          { id: 2, nama: 'Pewangi (liter)', qty: 6, min: 8, harga: 30000 },
          { id: 3, nama: 'Plastik kemasan (pak)', qty: 12, min: 5, harga: 15000 },
          { id: 4, nama: 'Pelembut (liter)', qty: 9, min: 6, harga: 25000 }
        ],
        purch: [
          { id: 1, tgl: today(), item: 1, qty: 10, total: 220000, sup: 'CV Kimia Jaya' }
        ],
        jurnal: [
          { id: 1, tgl: today(), ket: 'Pendapatan order 1001', tipe: 'Pemasukan', jml: 45000 },
          { id: 2, tgl: today(), ket: 'Pembelian deterjen', tipe: 'Pengeluaran', jml: 220000 },
          { id: 3, tgl: today(), ket: 'Bayar listrik', tipe: 'Pengeluaran', jml: 350000 },
          { id: 4, tgl: today(), ket: 'Pendapatan order 1003', tipe: 'Pemasukan', jml: 70000 }
        ],
        emp: [
          { id: 1, nama: 'Rina', jabatan: 'Kasir', gaji: 2800000, hadir: 24 },
          { id: 2, nama: 'Agus', jabatan: 'Operator Cuci', gaji: 2600000, hadir: 26 },
          { id: 3, nama: 'Dewi', jabatan: 'Penyetrika', gaji: 2500000, hadir: 22 }
        ],
        auth_logs: [],
        nextOrder: 1004
      };
    }

    let D = loadDB();
    if (!D.auth_logs) D.auth_logs = [];
    let currentUser = loadSession();
    let cur = 'dash';

    // Variabel Keamanan Login (Anti Brute-Force)
    let failedAttempts = 0;
    let lockoutTimer = null;
    let lockoutUntil = 0;

    // Data aplikasi disimpan di MySQL melalui api.php.
    // Seed lokal dipakai sementara sampai data awal dari server selesai dimuat.
    function loadDB() {
      return seedDatabase();
    }

    function saveDB(data = D) {
      fetch('api.php?action=save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      }).catch(() => notify('Gagal menyimpan ke server. Periksa koneksi database.', 'bad'));
    }

    async function loadServerDB() {
      try {
        const response = await fetch('api.php?action=load');
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || 'API error');
        if (result.data) D = result.data;
        else saveDB(D);
      } catch (error) {
        console.error(error);
        notify('Database server belum terhubung. Data demo sementara digunakan.', 'bad');
      }
    }

    function loadSession() {
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    }

    function saveSession(user) {
      try {
        if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
        else localStorage.removeItem(SESSION_KEY);
      } catch (e) {}
    }

    // Notifikasi Toast
    function notify(msg, type = 'ok') {
      const container = document.getElementById('toast-container');
      const el = document.createElement('div');
      el.className = `toast ${type}`;
      el.textContent = msg;
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s';
        setTimeout(() => el.remove(), 250);
      }, 2800);
    }

    // Modal Konfirmasi Custom
    let modalCallback = null;
    function openModal(title, desc, onConfirm) {
      document.getElementById('modal-title').textContent = title;
      document.getElementById('modal-desc').textContent = desc;
      modalCallback = onConfirm;
      document.getElementById('confirm-modal').style.display = 'flex';
    }

    function closeModal() {
      document.getElementById('confirm-modal').style.display = 'none';
      modalCallback = null;
    }

    document.getElementById('modal-confirm-btn').addEventListener('click', () => {
      if (modalCallback) modalCallback();
      closeModal();
    });

    function togglePass() {
      const p = document.getElementById('login-pass');
      const btn = document.getElementById('toggle-pass-btn');
      if (p.type === 'password') {
        p.type = 'text';
        btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
      } else {
        p.type = 'password';
        btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
      }
    }

    function startLockoutCountdown() {
      const btn = document.getElementById('btn-login');
      const errEl = document.getElementById('login-err');
      btn.disabled = true;

      if (lockoutTimer) clearInterval(lockoutTimer);
      lockoutTimer = setInterval(() => {
        const sisa = Math.ceil((lockoutUntil - Date.now()) / 1000);
        if (sisa <= 0) {
          clearInterval(lockoutTimer);
          lockoutTimer = null;
          btn.disabled = false;
          btn.textContent = 'Masuk ke Sistem';
          errEl.style.display = 'none';
        } else {
          btn.textContent = `Terkunci (${sisa} detik)`;
          errEl.textContent = `Terlalu banyak percobaan gagal (3x). Sistem dikunci sementara selama ${sisa} detik.`;
          errEl.style.display = 'block';
        }
      }, 250);
    }

    // Pencatatan Log Autentikasi ke Database
    function recordAuthLog(user, aksi) {
      if (!D.auth_logs) D.auth_logs = [];
      const waktu = new Date().toLocaleString('id-ID', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      });
      D.auth_logs.push({
        id: Date.now(),
        waktu,
        username: user.username,
        nama_lengkap: user.nama_lengkap,
        role: user.role,
        aksi
      });
      saveDB();
    }

    // Autentikasi & Sesi
    function checkAuth() {
      if (currentUser) {
        showApp();
      } else {
        showLogin();
      }
    }

    function showLogin() {
      document.getElementById('login-screen').style.display = 'flex';
      document.getElementById('erp-layout').style.display = 'none';
    }

    function showApp() {
      document.getElementById('login-screen').style.display = 'none';
      document.getElementById('erp-layout').style.display = 'flex';
      document.getElementById('user-info').innerHTML = `<b>${currentUser.nama_lengkap}</b><span>${currentUser.role}</span>`;
      document.getElementById('btn-reset').style.display = currentUser.role === 'Owner' ? 'flex' : 'none';
      cur = 'dash';
      go(cur);
    }

    function handleLogin(e) {
      e.preventDefault();
      if (Date.now() < lockoutUntil) return;

      const username = document.getElementById('login-user').value.trim();
      const password = document.getElementById('login-pass').value;
      const errEl = document.getElementById('login-err');
      errEl.style.display = 'none';

      const found = D.users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
      if (found) {
        failedAttempts = 0;
        currentUser = { id: found.id, username: found.username, nama_lengkap: found.nama_lengkap, role: found.role };
        saveSession(currentUser);
        recordAuthLog(currentUser, 'Login');
        document.getElementById('login-pass').value = '';
        notify(`Selamat datang, ${currentUser.nama_lengkap}!`);
        showApp();
      } else {
        failedAttempts++;
        if (failedAttempts >= 3) {
          failedAttempts = 0;
          lockoutUntil = Date.now() + 30000; // Kunci 30 detik
          startLockoutCountdown();
        } else {
          const sisa = 3 - failedAttempts;
          errEl.textContent = `Username atau password tidak sesuai. Sisa percobaan: ${sisa}x.`;
          errEl.style.display = 'block';
        }
      }
    }

    function handleLogout() {
      if (currentUser) {
        recordAuthLog(currentUser, 'Logout');
      }
      currentUser = null;
      saveSession(null);
      notify('Anda telah keluar dari sistem.');
      showLogin();
    }

    function confirmResetData() {
      if (currentUser?.role !== 'Owner') return;
      openModal(
        'Reset Data Demo',
        'Seluruh transaksi, order, stok, dan akun tambahan akan dikembalikan ke data awal demo. Lanjutkan?',
        () => {
          D = seedDatabase();
          saveDB();
          notify('Data berhasil dikembalikan ke kondisi demo awal.');
          go(cur);
        }
      );
    }

    // Helper Kalkulasi & Navigasi
    const C = id => (D.cust.find(c => c.id == id) || {}).nama || '-';
    const harga = o => (D.serv[o.layanan] || 0) * o.kg;
    const pemasukan = () => D.jurnal.filter(j => j.tipe === 'Pemasukan').reduce((a, b) => a + Number(b.jml), 0);
    const pengeluaran = () => D.jurnal.filter(j => j.tipe === 'Pengeluaran').reduce((a, b) => a + Number(b.jml), 0);
    const gaji = e => Number(e.gaji) * Math.min(Number(e.hadir), 26) / 26;

    function allowedMenus() {
      const allowed = ROLE_ACCESS[currentUser?.role] || ['dash'];
      return ALL_MENU.filter(m => allowed.includes(m[0]));
    }

    function nav() {
      const menus = allowedMenus();
      document.getElementById('nav').innerHTML = menus.map(m =>
        `<button class="${m[0] === cur ? 'on' : ''}" onclick="go('${m[0]}')">${m[1]}</button>`
      ).join('');
    }

    function go(p) {
      const allowed = ROLE_ACCESS[currentUser?.role] || ['dash'];
      if (!allowed.includes(p)) p = 'dash';
      cur = p;
      nav();
      document.getElementById('app').innerHTML = V[p]();
    }

    // Views Tiap Modul ERP
    const V = {
      dash() {
        const low = D.stock.filter(s => Number(s.qty) < Number(s.min));
        const act = D.orders.filter(o => o.status !== 'Selesai').length;
        const cnt = STAT.map(s => D.orders.filter(o => o.status === s).length);
        const mx = Math.max(1, ...cnt);
        const isOwner = currentUser?.role === 'Owner';

        const kpiHtml = isOwner
          ? `<div class="card kpi"><small>Pemasukan</small><b class="pos">${rp(pemasukan())}</b></div>
             <div class="card kpi"><small>Pengeluaran</small><b class="neg">${rp(pengeluaran())}</b></div>
             <div class="card kpi"><small>Laba bersih</small><b>${rp(pemasukan() - pengeluaran())}</b></div>
             <div class="card kpi"><small>Order aktif</small><b>${act} Order</b></div>`
          : `<div class="card kpi"><small>Order aktif</small><b>${act} Order</b></div>
             <div class="card kpi"><small>Total order hari ini</small><b>${D.orders.filter(o => o.tgl === today()).length} Order</b></div>
             <div class="card kpi"><small>Stok perlu restock</small><b class="${low.length ? 'neg' : 'pos'}">${low.length} Item</b></div>`;

        const recentOrders = D.orders.slice().reverse().slice(0, 5);

        return `
          <div class="page-header">
            <h2>Dashboard</h2>
            <span style="font-size:13px;color:var(--mut)">Tanggal: <b>${today()}</b></span>
          </div>
          <div class="grid g4">${kpiHtml}</div><br>
          <div class="grid g2">
            <div class="card">
              <h3>Order per tahap proses</h3>
              <div class="bar">
                ${STAT.map((s, i) => `
                  <div class="bar-col">
                    <b>${cnt[i]}</b>
                    <div class="bar-track">
                      <div class="bar-fill" style="height:${Math.round((cnt[i] / mx) * 100)}%;background:${STAT_COLORS[i]}"></div>
                    </div>
                    <span>${s}</span>
                  </div>
                `).join('')}
              </div>
            </div>
            <div class="card">
              <h3>Peringatan stok menipis</h3>
              ${low.length
                ? low.map(s => `<div class="stock-alert-item"><span>${s.nama}</span><span>Sisa ${s.qty} (min ${s.min})</span></div>`).join('')
                : '<p style="color:var(--ok);font-weight:600;font-size:14px">Semua stok bahan dalam kondisi aman.</p>'}
              <p class="note">${isOwner ? 'Gunakan fitur Restok Cepat di menu Inventori untuk menambah stok bahan baku secara langsung.' : 'Hubungi Owner jika terdapat stok bahan yang menipis.'}</p>
            </div>
          </div><br>
          <div class="card">
            <h3>Aktivitas Order Terakhir</h3>
            <div class="table-wrap">
              <table>
                <tr><th>No</th><th>Pelanggan</th><th>Layanan</th><th>Qty</th><th>Total</th><th>Status</th><th>Pembayaran</th></tr>
                ${recentOrders.map(o => `
                  <tr>
                    <td><b>#${o.id}</b></td>
                    <td>${C(o.cust)}</td>
                    <td>${o.layanan}</td>
                    <td>${o.kg}</td>
                    <td>${rp(harga(o))}</td>
                    <td><span class="tag t-${o.status}">${o.status}</span></td>
                    <td>${o.bayar == 1 ? '<span class="pos" style="font-weight:600">Lunas</span>' : '<span class="neg">Belum Bayar</span>'}</td>
                  </tr>
                `).join('')}
              </table>
            </div>
          </div>`;
      },

      jual() {
        return `
          <div class="page-header"><h2>Penjualan / Order Laundry</h2></div>
          <div class="card">
            <h3>Order baru</h3>
            <div class="row">
              <select id="oc">${D.cust.map(c => `<option value="${c.id}">${c.nama}</option>`).join('')}</select>
              <select id="ol">${Object.keys(D.serv).map(s => `<option value="${s}">${s} (${rp(D.serv[s])})</option>`).join('')}</select>
              <div style="display:flex;align-items:center;gap:6px">
                <input id="ok" type="number" step="0.5" min="0.5" value="1" style="width:90px">
                <span style="font-size:13px;color:var(--mut)">kg/pcs</span>
              </div>
              <button class="btn" onclick="addOrder()">Buat order</button>
            </div>
            <p class="note">Harga dihitung otomatis dari tarif layanan. Stok deterjen & pewangi berkurang 0,05 unit/kg. Poin loyalitas: 1 poin per Rp10.000.</p>
          </div><br>
          <div class="card">
            <div class="table-wrap">
              <table>
                <tr><th>No</th><th>Tanggal</th><th>Pelanggan</th><th>Layanan</th><th>Qty</th><th>Total</th><th>Status</th><th>Bayar</th><th>Aksi</th></tr>
                ${D.orders.slice().reverse().map(o => `
                  <tr>
                    <td><b>#${o.id}</b></td>
                    <td>${o.tgl}</td>
                    <td>${C(o.cust)}</td>
                    <td>${o.layanan}</td>
                    <td>${o.kg}</td>
                    <td><b>${rp(harga(o))}</b></td>
                    <td><span class="tag t-${o.status}">${o.status}</span></td>
                    <td>${o.bayar == 1
                      ? '<span class="pos" style="font-weight:600">Lunas</span>'
                      : `<button class="btn s o" onclick="pay(${o.id})">Bayar</button>`}
                    </td>
                    <td>${o.status !== 'Selesai'
                      ? `<button class="btn s" onclick="nextSt(${o.id})">Lanjut tahap</button>`
                      : '<span style="color:var(--mut);font-size:12px">Tuntas</span>'}
                    </td>
                  </tr>
                `).join('')}
              </table>
            </div>
          </div>`;
      },

      crm() {
        return `
          <div class="page-header"><h2>Pelanggan (CRM)</h2></div>
          <div class="card">
            <h3>Tambah Pelanggan Baru</h3>
            <div class="row">
              <input id="cn" placeholder="Nama pelanggan">
              <input id="ch" placeholder="No. HP (contoh: 0812-...)">
              <button class="btn" onclick="addCust()">Tambah</button>
            </div>
          </div><br>
          <div class="card">
            <div class="table-wrap">
              <table>
                <tr><th>Nama</th><th>No. HP</th><th>Total Order</th><th>Total Belanja</th><th>Poin</th><th>Level</th></tr>
                ${D.cust.map(c => {
                  const os = D.orders.filter(o => o.cust == c.id);
                  const tot = os.reduce((a, o) => a + harga(o), 0);
                  const lv = c.poin >= 100 ? 'Gold' : c.poin >= 40 ? 'Silver' : 'Reguler';
                  const lvStyle = lv === 'Gold'
                    ? 'background:#fef3c7;color:#b45309'
                    : (lv === 'Silver' ? 'background:#e2e8f0;color:#334155' : 'background:var(--pri2);color:var(--pri)');
                  return `
                    <tr>
                      <td><b>${c.nama}</b></td>
                      <td>${c.hp || '-'}</td>
                      <td>${os.length}x</td>
                      <td>${rp(tot)}</td>
                      <td><b>${c.poin}</b> pts</td>
                      <td><span class="tag" style="${lvStyle}">${lv}</span></td>
                    </tr>`;
                }).join('')}
              </table>
            </div>
            <p class="note">Level Member: <b>Reguler</b> (&lt; 40 poin), <b>Silver</b> (&ge; 40 poin), <b>Gold</b> (&ge; 100 poin).</p>
          </div>`;
      },

      inv() {
        return `
          <div class="page-header"><h2>Inventori Bahan</h2></div>
          <div class="card">
            <h3>Restok Cepat (Khusus Owner)</h3>
            <div class="row">
              <select id="ri">${D.stock.map(s => `<option value="${s.id}">${s.nama} — Sisa: ${s.qty} (${rp(s.harga)}/unit)</option>`).join('')}</select>
              <div style="display:flex;align-items:center;gap:6px">
                <input id="rq" type="number" min="1" value="5" style="width:90px">
                <span style="font-size:13px;color:var(--mut)">unit</span>
              </div>
              <input id="rs" placeholder="Nama Supplier" value="CV Kimia Jaya">
              <button class="btn" onclick="quickRestock()">Restok & Catat Jurnal</button>
            </div>
            <p class="note">Menambah stok inventori secara langsung dan otomatis mencatat pengeluaran pembelian ke Jurnal Kas.</p>
          </div><br>
          <div class="card">
            <div class="table-wrap">
              <table>
                <tr><th>Bahan</th><th>Stok Saat Ini</th><th>Stok Minimum</th><th>Harga Satuan</th><th>Nilai Aset</th><th>Status</th></tr>
                ${D.stock.map(s => {
                  const isLow = Number(s.qty) < Number(s.min);
                  return `
                    <tr>
                      <td><b>${s.nama}</b></td>
                      <td class="${isLow ? 'low' : ''}">${s.qty}</td>
                      <td>${s.min}</td>
                      <td>${rp(s.harga)}</td>
                      <td>${rp(s.qty * s.harga)}</td>
                      <td>${isLow
                        ? '<span class="tag" style="background:var(--bad-bg);color:var(--bad)">Perlu restock</span>'
                        : '<span class="tag" style="background:var(--ok-bg);color:var(--ok)">Aman</span>'}
                      </td>
                    </tr>`;
                }).join('')}
              </table>
            </div>
            <p class="note">Stok deterjen dan pewangi berkurang otomatis sebesar 0,05 unit per kg saat order laundry baru dibuat.</p>
          </div>`;
      },

      beli() {
        return `
          <div class="page-header"><h2>Pembelian Bahan Baku</h2></div>
          <div class="card">
            <h3>Catat Pembelian Baru</h3>
            <div class="row">
              <select id="pi">${D.stock.map(s => `<option value="${s.id}">${s.nama} (${rp(s.harga)})</option>`).join('')}</select>
              <input id="pq" type="number" min="1" value="5" style="width:90px" placeholder="Qty">
              <input id="ps" placeholder="Nama Supplier" value="CV Kimia Jaya">
              <button class="btn" onclick="addPurch()">Catat pembelian</button>
            </div>
            <p class="note">Mencatat pembelian akan otomatis menambah jumlah stok di Inventori dan mencatat transaksi Pengeluaran di Jurnal Kas.</p>
          </div><br>
          <div class="card">
            <h3>Riwayat Pembelian</h3>
            <div class="table-wrap">
              <table>
                <tr><th>Tanggal</th><th>Bahan</th><th>Qty</th><th>Supplier</th><th class="right">Total Biaya</th></tr>
                ${D.purch.slice().reverse().map(p => `
                  <tr>
                    <td>${p.tgl}</td>
                    <td><b>${(D.stock.find(s => s.id == p.item) || {}).nama || '-'}</b></td>
                    <td>${p.qty}</td>
                    <td>${p.sup}</td>
                    <td class="right"><b>${rp(p.total)}</b></td>
                  </tr>
                `).join('')}
              </table>
            </div>
          </div>`;
      },

      keu() {
        const m = pemasukan(), k = pengeluaran(), laba = m - k;
        return `
          <div class="page-header"><h2>Keuangan & Akuntansi</h2></div>
          <div class="grid g4">
            <div class="card kpi"><small>Total pemasukan</small><b class="pos">${rp(m)}</b></div>
            <div class="card kpi"><small>Total pengeluaran</small><b class="neg">${rp(k)}</b></div>
            <div class="card kpi"><small>Laba / (rugi) bersih</small><b class="${laba >= 0 ? 'pos' : 'neg'}">${rp(laba)}</b></div>
          </div><br>
          <div class="card">
            <h3>Catat Transaksi Manual</h3>
            <div class="row">
              <input id="jk" placeholder="Keterangan transaksi (misal: Bayar air PDAM)" style="min-width:240px">
              <select id="jt"><option value="Pengeluaran">Pengeluaran</option><option value="Pemasukan">Pemasukan</option></select>
              <input id="jj" type="number" min="1" placeholder="Jumlah (Rp)" style="width:150px">
              <button class="btn" onclick="addJ()">Simpan</button>
            </div>
          </div><br>
          <div class="card">
            <h3>Jurnal Kas Perusahaan</h3>
            <div class="table-wrap">
              <table>
                <tr><th>Tanggal</th><th>Keterangan</th><th>Tipe</th><th class="right">Jumlah</th></tr>
                ${D.jurnal.slice().reverse().map(j => `
                  <tr>
                    <td>${j.tgl}</td>
                    <td>${j.ket}</td>
                    <td><span class="tag" style="${j.tipe === 'Pemasukan' ? 'background:var(--ok-bg);color:var(--ok)' : 'background:var(--bad-bg);color:var(--bad)'}">${j.tipe}</span></td>
                    <td class="right ${j.tipe === 'Pemasukan' ? 'pos' : 'neg'}"><b>${j.tipe === 'Pemasukan' ? '+' : '-'}${rp(j.jml)}</b></td>
                  </tr>
                `).join('')}
              </table>
            </div>
          </div>`;
      },

      sdm() {
        const tot = D.emp.reduce((a, e) => a + gaji(e), 0);
        return `
          <div class="page-header"><h2>SDM & Penggajian</h2></div>
          <div class="card">
            <div class="table-wrap">
              <table>
                <tr><th>Nama Karyawan</th><th>Jabatan</th><th>Gaji Pokok</th><th>Kehadiran (Maks 26 hr)</th><th>Gaji Dibayar</th></tr>
                ${D.emp.map(e => `
                  <tr>
                    <td><b>${e.nama}</b></td>
                    <td>${e.jabatan}</td>
                    <td>${rp(e.gaji)}</td>
                    <td>
                      <b>${e.hadir}</b> hari
                      ${e.hadir < 26 ? `<button class="btn s o" style="margin-left:8px" onclick="hadir(${e.id})">+1 hadir</button>` : '<span class="tag" style="margin-left:8px;background:var(--ok-bg);color:var(--ok)">Full</span>'}
                    </td>
                    <td><b>${rp(gaji(e))}</b></td>
                  </tr>
                `).join('')}
              </table>
            </div>
            <p class="note">Rumus penggajian proporsional: Gaji Dibayar = Gaji Pokok &times; (Kehadiran / 26 hari kerja).</p>
            <div class="row" style="margin-top:16px;padding-top:14px;border-top:1px solid var(--bd);justify-content:space-between">
              <span style="font-size:15px">Total gaji bulan ini: <b style="color:var(--pri);font-size:18px">${rp(tot)}</b></span>
              <button class="btn" onclick="payroll(${tot})">Bayar gaji (catat ke jurnal)</button>
            </div>
          </div>`;
      },

      usr() {
        return `
          <div class="page-header"><h2>Manajemen Pengguna & Hak Akses</h2></div>
          <div class="card">
            <h3>Tambah Akun Pengguna Sistem</h3>
            <div class="row">
              <input id="un" placeholder="Nama lengkap">
              <input id="uu" placeholder="Username">
              <input id="up" type="password" placeholder="Password (min. 6 karakter)">
              <select id="ur">
                <option value="Kasir">Kasir</option>
                <option value="Owner">Owner</option>
              </select>
              <button class="btn" onclick="addUser()">Tambah Akun</button>
            </div>
            <p class="note">Password baru wajib minimal 6 karakter demi keamanan akun sistem. Hanya peran Owner dan Kasir yang tersedia.</p>
          </div><br>
          <div class="card">
            <h3>Daftar Pengguna Aktif</h3>
            <div class="table-wrap">
              <table>
                <tr><th>Nama Lengkap</th><th>Username</th><th>Peran (Role)</th><th>Akses Modul</th><th class="right">Aksi</th></tr>
                ${D.users.map(u => {
                  const isSelf = currentUser && u.id === currentUser.id;
                  const isPrimaryOwner = u.id === 1;
                  return `
                  <tr>
                    <td><b>${u.nama_lengkap}</b></td>
                    <td><code style="background:#f1f5f9;padding:3px 7px;border-radius:5px">${u.username}</code></td>
                    <td><span class="tag" style="background:var(--pri2);color:var(--pri)">${u.role}</span></td>
                    <td>${(ROLE_ACCESS[u.role] || []).length} modul aktif</td>
                    <td class="right">
                      ${(isSelf || isPrimaryOwner)
                        ? '<span style="color:var(--mut);font-size:12px">Akun Utama</span>'
                        : `<button class="btn s danger" onclick="deleteUser(${u.id})">Hapus Akses</button>`}
                    </td>
                  </tr>`;
                }).join('')}
              </table>
            </div>
          </div><br>
          <div class="card">
            <h3>Riwayat Login & Logout (Tersimpan di Database)</h3>
            <div class="table-wrap">
              <table>
                <tr><th>Waktu</th><th>Username</th><th>Nama Lengkap</th><th>Peran</th><th>Aktivitas</th></tr>
                ${(D.auth_logs || []).length
                  ? D.auth_logs.slice().reverse().slice(0, 15).map(l => `
                    <tr>
                      <td>${l.waktu}</td>
                      <td><code style="background:#f1f5f9;padding:2px 6px;border-radius:4px">${l.username}</code></td>
                      <td><b>${l.nama_lengkap}</b></td>
                      <td>${l.role}</td>
                      <td><span class="tag" style="${l.aksi === 'Login' ? 'background:var(--ok-bg);color:var(--ok)' : 'background:#eceff3;color:var(--mut)'}">${l.aksi}</span></td>
                    </tr>
                  `).join('')
                  : '<tr><td colspan="5" style="text-align:center;color:var(--mut)">Belum ada riwayat aktivitas login/logout.</td></tr>'}
              </table>
            </div>
          </div>`;
      }
    };

    // Aksi Transaksi ERP
    function addOrder() {
      const cust = +document.getElementById('oc').value;
      const layanan = document.getElementById('ol').value;
      const kg = +document.getElementById('ok').value;
      if (!kg || kg <= 0) {
        notify('Masukkan jumlah kg/pcs yang valid.', 'bad');
        return;
      }

      const newId = D.nextOrder++;
      D.orders.push({ id: newId, cust, layanan, kg, status: 'Diterima', tgl: today(), bayar: 0 });

      // Kurangi stok deterjen (id=1) dan pewangi (id=2)
      [1, 2].forEach(id => {
        const s = D.stock.find(x => x.id === id);
        if (s) s.qty = Math.max(0, +(s.qty - 0.05 * kg).toFixed(2));
      });

      saveDB();
      notify(`Order #${newId} berhasil dibuat & stok bahan disesuaikan.`);
      go('jual');
    }

    function nextSt(id) {
      const o = D.orders.find(x => x.id === id);
      if (!o) return;
      const idx = STAT.indexOf(o.status);
      if (idx >= 0 && idx < STAT.length - 1) {
        o.status = STAT[idx + 1];
        saveDB();
        notify(`Status order #${id} diperbarui menjadi "${o.status}".`);
        go('jual');
      }
    }

    function pay(id) {
      const o = D.orders.find(x => x.id === id);
      if (!o || o.bayar == 1) return;
      o.bayar = 1;
      const total = harga(o);

      D.jurnal.push({
        id: Date.now(),
        tgl: today(),
        ket: `Pendapatan order #${id}`,
        tipe: 'Pemasukan',
        jml: total
      });

      const c = D.cust.find(x => x.id == o.cust);
      const earnedPts = Math.floor(total / 10000);
      if (c) c.poin += earnedPts;

      saveDB();
      notify(`Pembayaran order #${id} lunas (${rp(total)}). +${earnedPts} poin pelanggan.`);
      go('jual');
    }

    function addCust() {
      const nama = document.getElementById('cn').value.trim();
      const hp = document.getElementById('ch').value.trim();
      if (!nama) {
        notify('Nama pelanggan wajib diisi.', 'bad');
        return;
      }
      D.cust.push({ id: Date.now(), nama, hp, poin: 0 });
      saveDB();
      notify(`Pelanggan "${nama}" berhasil ditambahkan.`);
      go('crm');
    }

    function quickRestock() {
      if (currentUser?.role !== 'Owner') return;
      const itemId = +document.getElementById('ri').value;
      const qty = +document.getElementById('rq').value;
      const sup = document.getElementById('rs').value.trim() || 'Supplier Umum';
      if (!qty || qty <= 0) {
        notify('Jumlah restok harus lebih dari 0.', 'bad');
        return;
      }
      const s = D.stock.find(x => x.id === itemId);
      if (!s) return;

      s.qty = +(Number(s.qty) + qty).toFixed(2);
      const total = qty * s.harga;

      D.purch.push({ id: Date.now(), tgl: today(), item: s.id, qty, total, sup });
      D.jurnal.push({
        id: Date.now() + 1,
        tgl: today(),
        ket: `Restok ${s.nama} (${qty} unit)`,
        tipe: 'Pengeluaran',
        jml: total
      });

      saveDB();
      notify(`Restok ${s.nama} (+${qty}) berhasil & pengeluaran dicatat ke Jurnal Kas.`);
      go('inv');
    }

    function addPurch() {
      if (currentUser?.role !== 'Owner') return;
      const itemId = +document.getElementById('pi').value;
      const qty = +document.getElementById('pq').value;
      const sup = document.getElementById('ps').value.trim() || 'Supplier Umum';
      if (!qty || qty <= 0) {
        notify('Jumlah pembelian harus lebih dari 0.', 'bad');
        return;
      }
      const s = D.stock.find(x => x.id === itemId);
      if (!s) return;

      s.qty = +(Number(s.qty) + qty).toFixed(2);
      const total = qty * s.harga;

      D.purch.push({ id: Date.now(), tgl: today(), item: s.id, qty, total, sup });
      D.jurnal.push({
        id: Date.now() + 1,
        tgl: today(),
        ket: `Pembelian ${s.nama} (${qty} unit)`,
        tipe: 'Pengeluaran',
        jml: total
      });

      saveDB();
      notify(`Pembelian ${s.nama} dicatat. Stok bertambah & jurnal diperbarui.`);
      go('beli');
    }

    function addJ() {
      const ket = document.getElementById('jk').value.trim();
      const tipe = document.getElementById('jt').value;
      const jml = +document.getElementById('jj').value;
      if (!ket || !jml || jml <= 0) {
        notify('Lengkapi keterangan dan jumlah transaksi dengan benar.', 'bad');
        return;
      }
      D.jurnal.push({ id: Date.now(), tgl: today(), ket, tipe, jml });
      saveDB();
      notify(`Transaksi ${tipe.toLowerCase()} berhasil dicatat ke jurnal.`);
      go('keu');
    }

    function hadir(id) {
      const e = D.emp.find(x => x.id === id);
      if (e && e.hadir < 26) {
        e.hadir++;
        saveDB();
        notify(`Kehadiran ${e.nama} bertambah menjadi ${e.hadir} hari.`);
        go('sdm');
      }
    }

    function payroll(total) {
      openModal(
        'Konfirmasi Pembayaran Gaji',
        `Catat pengeluaran pembayaran gaji seluruh karyawan sebesar ${rp(total)} ke dalam Jurnal Kas?`,
        () => {
          D.jurnal.push({
            id: Date.now(),
            tgl: today(),
            ket: 'Pembayaran gaji karyawan',
            tipe: 'Pengeluaran',
            jml: total
          });
          saveDB();
          notify(`Pembayaran gaji ${rp(total)} telah dicatat ke Jurnal Kas.`);
          go('keu');
        }
      );
    }

    function addUser() {
      if (currentUser?.role !== 'Owner') return;
      const nama_lengkap = document.getElementById('un').value.trim();
      const username = document.getElementById('uu').value.trim();
      const password = document.getElementById('up').value;
      const role = document.getElementById('ur').value;

      if (!nama_lengkap || !username || !password) {
        notify('Semua kolom akun baru wajib diisi.', 'bad');
        return;
      }

      if (password.length < 6) {
        notify('Password minimal 6 karakter demi keamanan.', 'bad');
        return;
      }

      if (D.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
        notify('Username sudah digunakan, pilih username lain.', 'bad');
        return;
      }

      const validRole = ['Owner', 'Kasir'].includes(role) ? role : 'Kasir';
      D.users.push({ id: Date.now(), username, password, nama_lengkap, role: validRole });
      saveDB();
      notify(`Akun pengguna "${username}" (${validRole}) berhasil dibuat.`);
      go('usr');
    }

    function deleteUser(id) {
      if (currentUser?.role !== 'Owner') return;
      const target = D.users.find(u => u.id === id);
      if (!target) return;

      if (target.id === 1 || (currentUser && target.id === currentUser.id)) {
        notify('Akun Owner utama atau akun yang sedang aktif tidak dapat dihapus.', 'bad');
        return;
      }

      openModal(
        'Hapus Akses Pengguna',
        `Yakin ingin menghapus akun "${target.nama_lengkap}" (${target.username})? Pengguna ini tidak akan bisa login lagi ke sistem.`,
        () => {
          D.users = D.users.filter(u => u.id !== id);
          saveDB();
          notify(`Akses pengguna "${target.nama_lengkap}" berhasil dihapus.`);
          go('usr');
        }
      );
    }

    // Inisialisasi: ambil data MySQL terlebih dahulu, lalu tampilkan aplikasi.
    (async function initApp() {
      await loadServerDB();
      checkAuth();
    })();
