// Import Firebase SDK dari CDN resmi
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, getDocs, addDoc, onSnapshot, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Konfigurasi Firebase milikmu
const firebaseConfig = {
  apiKey: "AIzaSyBzOiylsfD-PLtBSl1sEIL8UF13rserrbw",
  authDomain: "mama-fahrian.firebaseapp.com",
  projectId: "mama-fahrian",
  storageBucket: "mama-fahrian.firebasestorage.app",
  messagingSenderId: "552212888626",
  appId: "1:552212888626:web:012e49e7f6e83d1a5b902b"
};

// Inisialisasi Firebase & Firestore
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Ganti dengan nomor WhatsApp-mu
const NOMOR_WA_TOKO = '6282235890538';
let keranjang = [];
let daftarMenu = [];

function formatRupiah(angka) {
    return 'Rp ' + angka.toLocaleString('id-ID');
}

// Ambil Data Menu dari Firestore secara Real-time
function initRealtimeMenu() {
    const menuRef = collection(db, "menuMamaFahrian");
    
    onSnapshot(menuRef, (snapshot) => {
        daftarMenu = [];
        snapshot.forEach((doc) => {
            daftarMenu.push({ id: doc.id, ...doc.data() });
        });

        // Jika database online masih kosong, masukkan menu bawaan pertama kali
        if (daftarMenu.length === 0) {
            tambahMenuDefaultAwal();
        } else {
            renderMenu();
        }
    });
}

async function tambahMenuDefaultAwal() {
    const defaultMenus = [
        { nama: 'Mie Goreng Spesial', kategori: 'makanan', harga: 25000, desc: 'Mie goreng gurih dengan sayuran dan telur.' },
        { nama: 'Nasi Ayam Rempah', kategori: 'makanan', harga: 28000, desc: 'Nasi hangat dengan ayam berbumbu rempah dan pelengkap segar.' },
        { nama: 'Es Teh Manis', kategori: 'minuman', harga: 8000, desc: 'Teh manis dingin yang menyegarkan.' },
        { nama: 'Kopi Susu Dingin', kategori: 'minuman', harga: 18000, desc: 'Perpaduan kopi dan susu, disajikan dingin.' }
    ];

    for (let item of defaultMenus) {
        await addDoc(collection(db, "menuMamaFahrian"), item);
    }
}

function renderMenu() {
    const menuGrid = document.querySelector('.menu-grid');
    if (!menuGrid) return;
    menuGrid.innerHTML = '';

    daftarMenu.forEach(item => {
        const card = document.createElement('div');
        card.className = 'menu-card';
        card.setAttribute('data-category', item.kategori);
        card.innerHTML = `
            <div>
                <div class="card-header">
                    <span class="category-tag">${item.kategori.toUpperCase()}</span>
                    <span class="badge-ready">Ready</span>
                </div>
                <h4 class="item-name">${item.nama}</h4>
                <p class="item-desc">${item.desc}</p>
            </div>
            <div class="card-footer">
                <span class="item-price">${formatRupiah(item.harga)}</span>
                <button class="btn-tambah" onclick="tambahItem('${item.nama}', ${item.harga})">+ Tambah</button>
            </div>
        `;
        menuGrid.appendChild(card);
    });
}

window.tambahItem = function(nama, harga) {
    const inputNama = document.getElementById('customer-name');
    const inputKelas = document.getElementById('customer-class');
    const hintNama = document.getElementById('name-hint');

    if (!inputNama || !inputKelas) return;

    if (inputNama.value.trim() === '' || inputKelas.value.trim() === '') {
        inputNama.focus();
        hintNama.classList.add('error');
        hintNama.textContent = '⚠ Harap isi Nama dan Kelas terlebih dahulu!';
        return;
    }

    hintNama.classList.remove('error');
    hintNama.textContent = 'Nama dan kelas wajib diisi sebelum memesan.';

    const itemAda = keranjang.find(item => item.nama === nama);
    if (itemAda) {
        itemAda.jumlah += 1;
    } else {
        keranjang.push({ nama: nama, harga: harga, jumlah: 1 });
    }
    renderKeranjang();
};

window.ubahJumlah = function(index, perubahan) {
    keranjang[index].jumlah += perubahan;
    if (keranjang[index].jumlah <= 0) {
        keranjang.splice(index, 1);
    }
    renderKeranjang();
};

function renderKeranjang() {
    const container = document.getElementById('cart-items-container');
    const totalEl = document.getElementById('cart-total');
    if (!container) return;

    if (keranjang.length === 0) {
        container.className = 'cart-empty-state';
        container.innerHTML = 'Belum ada pilihan. Yuk, pilih dari menu!';
        totalEl.textContent = 'Rp 0';
        cekStatusTombol();
        return;
    }

    container.className = '';
    container.innerHTML = '';
    let totalHarga = 0;

    keranjang.forEach((item, index) => {
        const subtotal = item.harga * item.jumlah;
        totalHarga += subtotal;

        const itemDiv = document.createElement('div');
        itemDiv.className = 'cart-item';
        itemDiv.innerHTML = `
            <div>
                <div class="cart-item-title">${item.nama}</div>
                <div class="cart-item-price">${formatRupiah(item.harga)} x ${item.jumlah} = <strong>${formatRupiah(subtotal)}</strong></div>
            </div>
            <div class="cart-qty-controls">
                <button class="qty-btn" onclick="ubahJumlah(${index}, -1)">-</button>
                <span>${item.jumlah}</span>
                <button class="qty-btn" onclick="ubahJumlah(${index}, 1)">+</button>
            </div>
        `;
        container.appendChild(itemDiv);
    });

    totalEl.textContent = formatRupiah(totalHarga);
    cekStatusTombol();
}

window.cekStatusTombol = function() {
    const nama = document.getElementById('customer-name').value.trim();
    const kelas = document.getElementById('customer-class').value.trim();
    const btnSubmit = document.getElementById('btn-submit-order');
    if (!btnSubmit) return;

    if (nama !== '' && kelas !== '' && keranjang.length > 0) {
        btnSubmit.disabled = false;
        btnSubmit.classList.add('active');
    } else {
        btnSubmit.disabled = true;
        btnSubmit.classList.remove('active');
    }
};

window.kirimPesananWhatsApp = async function() {
    const nama = document.getElementById('customer-name').value.trim();
    const kelas = document.getElementById('customer-class').value.trim();
    if (nama === '' || kelas === '' || keranjang.length === 0) return;

    let total = 0;
    let daftarMenuTeks = '';

    keranjang.forEach((item, index) => {
        let subtotal = item.harga * item.jumlah;
        total += subtotal;
        daftarMenuTeks += `${index + 1}. ${item.nama} (${item.jumlah}x) = ${formatRupiah(subtotal)}\n`;
    });

    const sekarang = new Date();
    const hariIni = sekarang.toLocaleDateString('id-ID', { weekday: 'long', timeZone: 'Asia/Jakarta' });
    const tanggalIni = sekarang.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
    const jamIni = sekarang.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
    const waktuLengkap = `${hariIni}, ${tanggalIni} — Pukul ${jamIni} WIB`;

    // Simpan pesanan ke Database Firestore secara online
    try {
        await addDoc(collection(db, "riwayatPesananMama"), {
            nama: nama,
            kelas: kelas,
            waktu: waktuLengkap,
            detail: [...keranjang],
            total: total,
            timestamp: new Date()
        });
    } catch (error) {
        console.error("Gagal menyimpan pesanan:", error);
    }

    const pesanWA = 
`🔔 *PESANAN MASUK - MAMA FAHRIAN*

*Nama:* ${nama}
*Kelas:* ${kelas}
*Waktu:* ${waktuLengkap}

*Daftar Pesanan:*
${daftarMenuTeks}
*Total Pembayaran:* ${formatRupiah(total)}

Mohon segera diproses ya!`;

    const urlWhatsApp = `https://wa.me/${NOMOR_WA_TOKO}?text=${encodeURIComponent(pesanWA)}`;
    window.open(urlWhatsApp, '_blank');
};

// Filter Tab Makanan / Minuman & Inisialisasi Database
document.addEventListener('DOMContentLoaded', () => {
    initRealtimeMenu();

    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const filter = btn.getAttribute('data-filter');
            const menuCards = document.querySelectorAll('.menu-card');

            menuCards.forEach(card => {
                const kategori = card.getAttribute('data-category');
                if (filter === 'semua' || kategori === filter) {
                    card.style.display = 'flex';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });
});
