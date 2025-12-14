// --- OYUN AYARLARI ---
const MAKS_TUR = 15;
const TAMIR_GEREKSINIMI = 75;
const OPSIYONLAR = {
    1: { ad: "Kapsamlı Keşif", maliyet: 25, etki: { Malzeme: 15, Oksijen: 5 }, risk_degisimi: 5 },
    2: { ad: "Temel Toplama", maliyet: 10, etki: { Enerji: 25, Malzeme: 5 }, risk_degisimi: 0 },
    3: { ad: "Oksijen Üretimi", maliyet: 5, etki: { Oksijen: 30, Enerji: 5 }, risk_degisimi: -2 }
};

let durum = {
    tur: 1,
    enerji: 100,
    malzeme: 0,
    oksijen: 100,
    risk: 0,
    mesaj: "",
    oyunBitti: false
};

// --- DOM Elementleri ---
const turGosterge = document.getElementById('tur-gosterge');
const enerjiDOM = document.getElementById('enerji-gosterge');
const malzemeDOM = document.getElementById('malzeme-gosterge');
const oksijenDOM = document.getElementById('oksijen-gosterge');
const riskDOM = document.getElementById('risk-gosterge');
const sonucMesaji = document.getElementById('sonuc-mesaji');
const eylemButonlari = document.getElementById('eylem-alani').querySelectorAll('button');

// --- FONKSİYONLAR ---

function oyunuYukle() {
    const kaydedilenDurum = localStorage.getItem('mars_kasifi');
    if (kaydedilenDurum) {
        durum = JSON.parse(kaydedilenDurum);
    } else {
        oyunuSifirla(false);
    }
    ekraniGuncelle();
    butonlariKontrolEt();
}

function oyunuKaydet() {
    localStorage.setItem('mars_kasifi', JSON.stringify(durum));
}

function ekraniGuncelle() {
    turGosterge.innerText = `Tur: ${durum.tur} / Kalan: ${MAKS_TUR - durum.tur + 1}`;
    enerjiDOM.innerText = `Enerji: ${durum.enerji}`;
    malzemeDOM.innerText = `Malzeme: ${durum.malzeme} / Gereken: ${TAMIR_GEREKSINIMI}`;
    oksijenDOM.innerText = `Oksijen: ${durum.oksijen}`;
    riskDOM.innerText = `Risk Seviyesi: ${durum.risk}%`;
    sonucMesaji.innerText = durum.mesaj;
    
    // Oksijen ve Malzeme kritik seviyeler için renk değiştirme
    oksijenDOM.style.color = durum.oksijen < 30 ? '#ff6347' : '#64b5f6';
    malzemeDOM.style.color = durum.malzeme >= TAMIR_GEREKSINIMI ? '#2ecc71' : '#fcc419';
    
    butonlariKontrolEt();
}

function butonlariKontrolEt() {
    eylemButonlari.forEach(button => {
        if (durum.oyunBitti) {
            button.disabled = true;
            return;
        }
        const eylemIndex = parseInt(button.onclick.toString().match(/\d+/)[0]);
        const maliyet = OPSIYONLAR[eylemIndex].maliyet;
        button.disabled = durum.enerji < maliyet;
    });
}

function eylemSec(eylemNo) {
    if (durum.oyunBitti) return;
    
    const secilen = OPSIYONLAR[eylemNo];
    
    if (durum.enerji < secilen.maliyet) {
        durum.mesaj = "Yetersiz Enerji! Başka bir eylem seçin.";
        ekraniGuncelle();
        return;
    }

    // 1. Enerji Harcama ve Etki
    durum.enerji -= secilen.maliyet;
    let turMesaji = `${secilen.ad} seçildi.`;
    
    for (const [kaynak, miktar] of Object.entries(secilen.etki)) {
        const altKaynak = kaynak.toLowerCase();
        durum[altKaynak] += miktar;
        turMesaji += ` (+${miktar} ${kaynak})`;
    }

    // 2. Risk Değişimi
    durum.risk = Math.min(100, Math.max(0, durum.risk + secilen.risk_degisimi));
    
    // 3. Hayatta Kalma Kontrolü (Oksijen Tüketimi)
    durum.oksijen -= 10;
    
    // 4. Tur Sonu Olayları (Risk)
    durum.mesaj = turMesaji;
    if (durum.risk >= 50 && Math.random() < durum.risk / 100) {
        const kayip = Math.floor(Math.random() * 10) + 5;
        const kayipKaynak = (Math.random() < 0.5) ? 'malzeme' : 'enerji';
        durum[kayipKaynak] = Math.max(0, durum[kayipKaynak] - kayip);
        durum.mesaj += ` | DİKKAT: Yüksek Risk nedeniyle ${kayip} ${kayipKaynak.toUpperCase()} kaybettiniz!`;
        durum.risk = Math.max(0, durum.risk - 10); // Riski düşür ki üst üste gelmesin
    }

    // 5. Turu İlerlet
    durum.tur++;

    // 6. Sonuç Kontrolü
    oyunBitisiniKontrolEt();

    ekraniGuncelle();
    oyunuKaydet();
}

function oyunBitisiniKontrolEt() {
    if (durum.oyunBitti) return;

    if (durum.malzeme >= TAMIR_GEREKSINIMI) {
        durum.mesaj = `BAŞARI! Aracı tamir ettiniz ve ${durum.tur}. turda Mars'tan ayrıldınız.`;
        durum.oyunBitti = true;
    } else if (durum.tur > MAKS_TUR) {
        durum.mesaj = `GÖREV BAŞARISIZ! ${MAKS_TUR} tur geçti. Kurtarma ekibi ulaştığında aracınız tamir edilemedi.`;
        durum.oyunBitti = true;
    } else if (durum.oksijen <= 0 || durum.enerji <= 0) {
        durum.mesaj = `HAYATTA KALAMADINIZ! ${durum.oksijen <= 0 ? 'Oksijen' : 'Enerji'} bitti. Kurtarma görevi başarısız oldu.`;
        durum.oyunBitti = true;
    }
}

function oyunuSifirla(onay = true) {
    if (onay && !confirm("Yeni göreve başlamak istediğinizden emin misiniz?")) return;
    
    durum = {
        tur: 1,
        enerji: 100,
        malzeme: 0,
        oksijen: 100,
        risk: 0,
        mesaj: "Görev: 15. Tura kadar 75 Malzeme toplayın ve hayatta kalın!",
        oyunBitti: false
    };
    localStorage.removeItem('mars_kasifi');
    ekraniGuncelle();
    oyunuYukle(); // Yeniden yükle ki butonlar aktif olsun
}

window.onload = oyunuYukle;
  
