import {
  PASAR_CATALOG,
  formatRupiah,
  type PasarEconomyManager,
  type PasarEconomyState
} from './pasarEconomy';
import {
  DISTRIBUTION_IPS_REFLECTION,
  DISTRIBUTION_PACKAGES,
  IPS_KEY_CONCEPTS,
  PRICE_TIERS,
  TRADING_BUYERS,
  TRADING_IPS_REFLECTION,
  getDistributionPackageById,
  getPriceOptionsForCost,
  hasPremiumQualityAttribute,
  type PriceTierId,
  type TradingBuyerId
} from './pasarPaket3';

export type TradingSubView = 'stock' | 'buyers' | 'report';

export interface Paket3UiContext {
  economy: PasarEconomyManager;
  tradingSubView: TradingSubView;
  focusedBuyerId: TradingBuyerId | null;
  moveQtyByItem: Record<string, number>;
  buyerSelectedItem: Record<TradingBuyerId, string>;
  buyerSelectedQty: Record<TradingBuyerId, number>;
  buyerFeedback: Record<TradingBuyerId, { kind: 'ok' | 'err'; text: string } | null>;
  tradingReflectionFeedback: { kind: 'ok' | 'err'; text: string } | null;
  distributionReflectionFeedback: { kind: 'ok' | 'err'; text: string } | null;
  setTradingSubView: (view: TradingSubView) => void;
  setFocusedBuyerId: (id: TradingBuyerId | null) => void;
  setTradingReflectionFeedback: (fb: { kind: 'ok' | 'err'; text: string } | null) => void;
  setDistributionReflectionFeedback: (fb: { kind: 'ok' | 'err'; text: string } | null) => void;
  onPlayChime: () => void;
  onShowToast: (msg: string) => void;
  onRerender: () => void;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function makeMetricCard(label: string, value: string): HTMLElement {
  const box = el('div', 'mq05d-metric-box');
  box.append(el('span', 'mq05d-metric-label', label), el('strong', 'mq05d-metric-val', value));
  return box;
}

/**
 * Merender tab 🏪 KIOS PEDAGANG CILIK (BUILD 0.5F) dengan 3 sub-panel:
 * 1. Kelola Stok & Harga Jual
 * 2. Layani 4 Pembeli
 * 3. Laporan Usaha Kios + Refleksi IPS
 */
export function renderTradingTabView(
  container: HTMLElement,
  state: PasarEconomyState,
  ctx: Paket3UiContext
): void {
  const { trading } = state;

  if (trading.missionStatus === 'LOCKED') {
    const locked = el('div', 'mq05d-alert is-info');
    locked.append(
      el('strong', undefined, '🔒 Misi Pedagang Cilik Belum Terbuka'),
      el(
        'p',
        undefined,
        'Selesaikan Misi Belanja Cerdas (4/4 lokasi & tepat Rp200.000) terlebih dahulu agar kamu memiliki barang nyata untuk dijual di Kios Pedagang Cilik.'
      )
    );
    container.append(locked);
    return;
  }

  if (trading.missionStatus === 'AVAILABLE') {
    const avail = el('div', 'mq05d-alert is-info');
    avail.append(
      el('strong', undefined, '🏪 Kios Pedagang Cilik Siap Dibuka!'),
      el(
        'p',
        undefined,
        'Temui Penjaga Pasar di Zona 1 (Gerbang Pasar) untuk mendengarkan arahan dan menerima Misi Pedagang Cilik, lalu kelola stok dan layani 4 pembeli di Zona 5.'
      )
    );
    container.append(avail);
    return;
  }

  const servedCount = ctx.economy.getServedBuyerCount();
  const totalKioskUnits = ctx.economy.getTotalKioskUnits();

  // Sub-navigasi 3 bagian utama Pedagang Cilik
  const subBar = el('div', 'mq05f-subbar');
  const subTabs: Array<{ id: TradingSubView; label: string }> = [
    { id: 'stock', label: `📦 KELOLA STOK & HARGA (${totalKioskUnits})` },
    { id: 'buyers', label: `🧑‍🤝‍🧑 LAYANI PEMBELI (${servedCount}/4)` },
    { id: 'report', label: '📊 LAPORAN USAHA KIOS' }
  ];
  subTabs.forEach((st) => {
    const btn = el(
      'button',
      `mq05f-sub-btn ${ctx.tradingSubView === st.id ? 'is-active' : ''}`,
      st.label
    );
    btn.type = 'button';
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      ctx.setTradingSubView(st.id);
      ctx.onRerender();
    });
    subBar.append(btn);
  });
  container.append(subBar);

  if (trading.missionStatus === 'COMPLETED') {
    const doneBanner = el('div', 'mq05d-complete-banner mq05f-done-banner');
    doneBanner.append(
      el('div', 'mq05d-complete-badge', '🏪 MISI PEDAGANG CILIK SELESAI (4/4 PEMBELI)'),
      el(
        'h2',
        'mq05d-complete-title',
        `PENDAPATAN ${formatRupiah(trading.totalRevenue)} • UNTUNG KOTOR ${formatRupiah(trading.totalGrossProfit)}`
      ),
      el(
        'p',
        'mq05d-complete-desc',
        'Hebat! Kamu sudah melayani seluruh 4 pembeli di Kios Pedagang Cilik. Periksa Laporan Usaha Kios & jawab Refleksi IPS, lalu temui Petugas Distribusi di Zona 5 untuk memulai Misi Distribusi!'
      )
    );
    container.append(doneBanner);
  }

  if (ctx.tradingSubView === 'stock') {
    renderStockAndPricingPanel(container, state, ctx);
  } else if (ctx.tradingSubView === 'buyers') {
    renderBuyersPanel(container, state, ctx);
  } else {
    renderBusinessReportPanel(container, state, ctx);
  }
}

function renderStockAndPricingPanel(
  container: HTMLElement,
  state: PasarEconomyState,
  ctx: Paket3UiContext
): void {
  const hint = el('div', 'mq05d-alert is-info');
  hint.append(
    el('strong', undefined, 'Aturan Stok & Penetapan Harga Jual'),
    el(
      'p',
      undefined,
      'Pindahkan barang NYATA dari inventaris hasil belanja Paket 2 ke stok kios (tanpa stok gratis & saldo tidak berubah saat pindah). Harga jual dibulatkan ke atas ke kelipatan Rp500 terdekat dari harga modal aktual.'
    )
  );
  container.append(hint);

  const grid = el('div', 'mq05f-two-col');

  // KOLOM KIRI: Inventaris Pemain -> Pindah ke Kios
  const invBox = el('div', 'mq05d-panel-box');
  invBox.append(el('h3', 'mq05d-panel-title', '🎒 INVENTARIS PEMAIN (SIAP DIPINDAH KE KIOS)'));

  const ownedEntries = Object.entries(state.inventory).filter(([, qty]) => qty > 0);
  if (ownedEntries.length === 0) {
    invBox.append(
      el(
        'div',
        'mq05d-cart-empty',
        'Semua barang milikmu sudah dipindahkan ke stok kios atau sudah terjual.'
      )
    );
  } else {
    const invList = el('div', 'mq05f-item-list');
    ownedEntries.forEach(([itemId, ownedQty]) => {
      const item = PASAR_CATALOG.find((c) => c.id === itemId);
      const verifiedCost = ctx.economy.getVerifiedUnitCost(itemId);
      const moveQty = Math.min(ownedQty, Math.max(1, ctx.moveQtyByItem[itemId] ?? 1));
      ctx.moveQtyByItem[itemId] = moveQty;

      const card = el('div', 'mq05f-stock-card');
      const head = el('div', 'mq05f-stock-head');
      head.append(
        el('strong', undefined, item ? `${item.name} (${item.unit})` : itemId),
        el('span', 'mq05f-qty-chip', `Stok: ${ownedQty}`)
      );
      card.append(head);

      const meta = el(
        'div',
        'mq05f-stock-meta',
        `${item?.locationName ?? 'Pasar Murakata'} • Label: ${item?.qualityTag ?? 'Standar'}`
      );
      card.append(meta);

      if (verifiedCost === null) {
        card.append(
          el(
            'div',
            'mq05f-warn-text',
            '⚠️ Catatan harga beli aktual Paket 2 tidak ditemukan sehingga tidak dapat dijual.'
          )
        );
      } else {
        card.append(
          el('div', 'mq05f-cost-line', `Modal aktual (rata-rata tertimbang): ${formatRupiah(verifiedCost)} / satuan`)
        );

        const controls = el('div', 'mq05f-move-controls');
        const qtyWrap = el('div', 'mq05d-qty-wrap');
        const btnMinus = el('button', 'mq05d-qty-btn', '−');
        btnMinus.type = 'button';
        btnMinus.disabled = moveQty <= 1 || state.trading.missionStatus !== 'ACTIVE';
        btnMinus.addEventListener('click', (e) => {
          e.stopPropagation();
          ctx.moveQtyByItem[itemId] = Math.max(1, moveQty - 1);
          ctx.onRerender();
        });

        const qtyVal = el('span', 'mq05d-qty-val', `${moveQty}`);

        const btnPlus = el('button', 'mq05d-qty-btn', '+');
        btnPlus.type = 'button';
        btnPlus.disabled = moveQty >= ownedQty || state.trading.missionStatus !== 'ACTIVE';
        btnPlus.addEventListener('click', (e) => {
          e.stopPropagation();
          ctx.moveQtyByItem[itemId] = Math.min(ownedQty, moveQty + 1);
          ctx.onRerender();
        });

        qtyWrap.append(btnMinus, qtyVal, btnPlus);

        const btnMove = el('button', 'mq05f-action-btn is-primary', `PINDAH ${moveQty} KE KIOS ➔`);
        btnMove.type = 'button';
        btnMove.disabled = state.trading.missionStatus !== 'ACTIVE';
        btnMove.addEventListener('click', (e) => {
          e.stopPropagation();
          const res = ctx.economy.moveInventoryToKiosk(itemId, moveQty);
          if (!res.ok) {
            ctx.onShowToast(res.error ?? 'Gagal memindahkan barang.');
            return;
          }
          ctx.moveQtyByItem[itemId] = 1;
          ctx.onPlayChime();
          ctx.onShowToast(`📦 ${item?.name ?? itemId} ×${moveQty} dipindahkan ke Kios Pedagang Cilik.`);
        });

        controls.append(qtyWrap, btnMove);
        card.append(controls);
      }

      invList.append(card);
    });
    invBox.append(invList);
  }

  // KOLOM KANAN: Stok Kios -> Atur Harga Jual & Kembalikan
  const kioskBox = el('div', 'mq05d-panel-box');
  kioskBox.append(el('h3', 'mq05d-panel-title', '🏪 STOK KIOS & PENGATURAN HARGA JUAL'));

  const kioskEntries = Object.values(state.trading.kioskStock).filter((s) => s.qty > 0);
  if (kioskEntries.length === 0) {
    kioskBox.append(
      el(
        'div',
        'mq05d-cart-empty',
        'Rak Kios Pedagang Cilik masih kosong. Pindahkan minimal 1 barang dari tiap kategori kebutuhan pembeli di kolom kiri.'
      )
    );
  } else {
    const kioskList = el('div', 'mq05f-item-list');
    kioskEntries.forEach((stock) => {
      const item = PASAR_CATALOG.find((c) => c.id === stock.itemId);
      const priceOpts = getPriceOptionsForCost(stock.unitCost);
      const premiumEligible = item ? hasPremiumQualityAttribute(item) : false;

      const card = el('div', 'mq05f-stock-card is-kiosk');
      const head = el('div', 'mq05f-stock-head');
      head.append(
        el('strong', undefined, item ? `${item.name} (${item.unit})` : stock.itemId),
        el('span', 'mq05f-qty-chip is-kiosk', `Di Kios: ${stock.qty}`)
      );
      card.append(head);

      const qualText = premiumEligible
        ? `⭐ Kualitas Khusus (${item?.qualityTag}) — Layak Harga Premium`
        : `🏷️ Label "${item?.qualityTag ?? 'Standar'}" — Maksimal Harga Standar untuk Pembeli Kualitas`;
      card.append(
        el('div', 'mq05f-stock-meta', qualText),
        el(
          'div',
          'mq05f-cost-line',
          `Modal: ${formatRupiah(stock.unitCost)}  •  Harga Jual: ${formatRupiah(stock.sellingPrice)}  •  Untung/satuan: +${formatRupiah(stock.sellingPrice - stock.unitCost)}`
        )
      );

      // 3 Pilihan Tingkat Harga Jual (Promo +5%, Standar +15%, Premium +25%)
      const tierRow = el('div', 'mq05f-tier-row');
      PRICE_TIERS.forEach((tier) => {
        const tierPrice = priceOpts[tier.id];
        const isSelected = stock.priceTier === tier.id;
        const btn = el(
          'button',
          `mq05f-tier-btn ${isSelected ? 'is-selected' : ''}`,
          `${tier.id === 'promo' ? 'Promo +5%' : tier.id === 'standar' ? 'Standar +15%' : 'Premium +25%'}\n${formatRupiah(tierPrice)}`
        );
        btn.type = 'button';
        btn.title = tier.shortDesc;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const res = ctx.economy.setKioskItemPriceTier(stock.itemId, tier.id);
          if (!res.ok) {
            ctx.onShowToast(res.error ?? 'Gagal mengubah harga.');
          } else {
            ctx.onPlayChime();
          }
        });
        tierRow.append(btn);
      });
      card.append(tierRow);

      const foot = el('div', 'mq05f-kiosk-foot');
      const btnReturn = el('button', 'mq05d-mini-btn', '↩ KEMBALIKAN 1 KE INVENTARIS');
      btnReturn.type = 'button';
      btnReturn.addEventListener('click', (e) => {
        e.stopPropagation();
        const res = ctx.economy.returnKioskToInventory(stock.itemId, 1);
        if (!res.ok) {
          ctx.onShowToast(res.error ?? 'Gagal mengembalikan barang.');
        } else {
          ctx.onShowToast(`↩ 1× ${item?.name ?? stock.itemId} dikembalikan ke inventaris.`);
        }
      });
      foot.append(btnReturn);
      card.append(foot);

      kioskList.append(card);
    });
    kioskBox.append(kioskList);
  }

  grid.append(invBox, kioskBox);
  container.append(grid);
}

function renderBuyersPanel(
  container: HTMLElement,
  state: PasarEconomyState,
  ctx: Paket3UiContext
): void {
  const intro = el('div', 'mq05d-alert is-info');
  intro.append(
    el('strong', undefined, 'Layani Keempat Pembeli Sesuai Perilaku & Kategori Kebutuhannya'),
    el(
      'p',
      undefined,
      'Setiap pembeli memiliki kepekaan harga berbeda (Pembeli Hemat, Pembeli Kualitas, Pembeli Umum). Jika pembeli menolak harga, ubah tingkat harga barang lalu tawarkan kembali!'
    )
  );
  container.append(intro);

  const buyersGrid = el('div', 'mq05f-buyers-grid');

  TRADING_BUYERS.forEach((buyer) => {
    const isServed = state.trading.servedBuyers[buyer.id] === true;
    const isFocused = ctx.focusedBuyerId === buyer.id;
    const eligible = ctx.economy.getEligibleKioskItemsForBuyer(buyer.id);

    const card = el(
      'div',
      `mq05f-buyer-card ${isServed ? 'is-served' : ''} ${isFocused ? 'is-focused' : ''}`
    );

    const head = el('div', 'mq05f-buyer-head');
    const titleWrap = el('div');
    titleWrap.append(
      el('div', 'mq05f-buyer-tag', buyer.needTitle),
      el('h3', 'mq05f-buyer-name', buyer.name)
    );
    const statusChip = el(
      'span',
      `mq05d-status-chip ${isServed ? 'is-done' : 'is-pending'}`,
      isServed ? '✓ SUDAH DILAYANI' : buyer.behaviorLabel
    );
    head.append(titleWrap, statusChip);
    card.append(head);

    card.append(
      el('div', 'mq05f-buyer-quote', `“${isServed ? buyer.thankYouDialog : buyer.greetingDialog}”`),
      el('div', 'mq05f-buyer-hint', `Kategori: ${buyer.categoryLabel} • ${buyer.behaviorHint}`)
    );

    if (isServed) {
      const saleRec = state.trading.salesHistory.find((s) => s.buyerId === buyer.id);
      if (saleRec) {
        const recLine = el(
          'div',
          'mq05f-served-summary',
          `Terjual: ${saleRec.itemName} ×${saleRec.qty} • Pendapatan: ${formatRupiah(saleRec.revenue)} • Untung Kotor: +${formatRupiah(saleRec.grossProfit)}`
        );
        card.append(recLine);
      }
      buyersGrid.append(card);
      return;
    }

    if (eligible.length === 0) {
      const warn = el('div', 'mq05f-warn-box');
      warn.append(
        el(
          'p',
          undefined,
          `⚠️ Stok kategori ${buyer.categoryLabel} di Kios Pedagang Cilik masih kosong. Pindahkan barang kategori ini dari inventarismu terlebih dahulu.`
        )
      );
      const goStockBtn = el('button', 'mq05d-mini-btn', '📦 BUKA KELOLA STOK');
      goStockBtn.type = 'button';
      goStockBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        ctx.setTradingSubView('stock');
        ctx.onRerender();
      });
      warn.append(goStockBtn);
      card.append(warn);
      buyersGrid.append(card);
      return;
    }

    // Pilihan produk dinamis HANYA dari stok kios milik pemain pada kategori ini
    let selectedId = ctx.buyerSelectedItem[buyer.id];
    if (!eligible.some((e) => e.item.id === selectedId)) {
      selectedId = eligible[0].item.id;
      ctx.buyerSelectedItem[buyer.id] = selectedId;
    }
    const chosen = eligible.find((e) => e.item.id === selectedId) ?? eligible[0];

    const pickRow = el('div', 'mq05f-pick-row');
    eligible.forEach(({ item, stock }) => {
      const active = item.id === chosen.item.id;
      const btn = el(
        'button',
        `mq05f-pick-btn ${active ? 'is-active' : ''}`,
        `${item.name} (Stok ${stock.qty}) • ${formatRupiah(stock.sellingPrice)}`
      );
      btn.type = 'button';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        ctx.buyerSelectedItem[buyer.id] = item.id;
        ctx.buyerSelectedQty[buyer.id] = 1;
        ctx.buyerFeedback[buyer.id] = null;
        ctx.onRerender();
      });
      pickRow.append(btn);
    });
    card.append(pickRow);

    // Quick adjust harga jual langsung di kartu pembeli agar ramah layar sentuh
    const priceOpts = getPriceOptionsForCost(chosen.stock.unitCost);
    const quickTierRow = el('div', 'mq05f-tier-row is-compact');
    PRICE_TIERS.forEach((tier) => {
      const btn = el(
        'button',
        `mq05f-tier-btn ${chosen.stock.priceTier === tier.id ? 'is-selected' : ''}`,
        `${tier.id === 'promo' ? 'Promo +5%' : tier.id === 'standar' ? 'Standar +15%' : 'Premium +25%'} (${formatRupiah(priceOpts[tier.id])})`
      );
      btn.type = 'button';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const res = ctx.economy.setKioskItemPriceTier(chosen.item.id, tier.id);
        if (res.ok) {
          ctx.buyerFeedback[buyer.id] = null;
          ctx.onPlayChime();
        }
      });
      quickTierRow.append(btn);
    });
    card.append(quickTierRow);

    // Pemilih jumlah jual + ringkasan pendapatan & estimasi keuntungan kotor
    const sellQty = Math.min(chosen.stock.qty, Math.max(1, ctx.buyerSelectedQty[buyer.id] ?? 1));
    ctx.buyerSelectedQty[buyer.id] = sellQty;

    const previewRevenue = chosen.stock.sellingPrice * sellQty;
    const previewCogs = chosen.stock.unitCost * sellQty;
    const previewProfit = previewRevenue - previewCogs;

    const calcBox = el(
      'div',
      'mq05f-calc-preview',
      `Jual ${sellQty}× ${chosen.item.name} @ ${formatRupiah(chosen.stock.sellingPrice)} = Pendapatan ${formatRupiah(previewRevenue)} (Modal ${formatRupiah(previewCogs)} → Untung Kotor +${formatRupiah(previewProfit)})`
    );
    card.append(calcBox);

    const fb = ctx.buyerFeedback[buyer.id];
    if (fb) {
      card.append(el('div', `mq05f-buyer-fb ${fb.kind === 'ok' ? 'is-ok' : 'is-err'}`, fb.text));
    }

    const actionRow = el('div', 'mq05f-move-controls');
    const qtyWrap = el('div', 'mq05d-qty-wrap');
    const btnM = el('button', 'mq05d-qty-btn', '−');
    btnM.type = 'button';
    btnM.disabled = sellQty <= 1;
    btnM.addEventListener('click', (e) => {
      e.stopPropagation();
      ctx.buyerSelectedQty[buyer.id] = Math.max(1, sellQty - 1);
      ctx.onRerender();
    });
    const qtyTxt = el('span', 'mq05d-qty-val', `${sellQty}`);
    const btnP = el('button', 'mq05d-qty-btn', '+');
    btnP.type = 'button';
    btnP.disabled = sellQty >= chosen.stock.qty;
    btnP.addEventListener('click', (e) => {
      e.stopPropagation();
      ctx.buyerSelectedQty[buyer.id] = Math.min(chosen.stock.qty, sellQty + 1);
      ctx.onRerender();
    });
    qtyWrap.append(btnM, qtyTxt, btnP);

    const btnSell = el('button', 'mq04a-btn mq04a-btn-accept mq05f-sell-btn', '✓ KONFIRMASI JUAL');
    btnSell.type = 'button';
    btnSell.addEventListener('click', (e) => {
      e.stopPropagation();
      const res = ctx.economy.sellToBuyer(buyer.id, chosen.item.id, sellQty);
      if (!res.ok) {
        ctx.buyerFeedback[buyer.id] = {
          kind: 'err',
          text: res.error ?? 'Penjualan ditolak.'
        };
        ctx.onShowToast(res.rejectedByBuyer ? '❌ Pembeli menolak harga — sesuaikan tingkat harga jual!' : (res.error ?? 'Gagal menjual.'));
        ctx.onRerender();
        return;
      }

      ctx.buyerFeedback[buyer.id] = {
        kind: 'ok',
        text: `✅ Terjual! Pendapatan +${formatRupiah(res.sale?.revenue ?? 0)} masuk ke dompet (Keuntungan kotor +${formatRupiah(res.sale?.grossProfit ?? 0)}).`
      };
      ctx.onPlayChime();
      ctx.onShowToast(
        res.tradingJustCompleted
          ? '🎉 Keempat pembeli sudah dilayani! Lihat Laporan Usaha Kios & temui Petugas Distribusi di Zona 5.'
          : `✅ ${buyer.name} dilayani! Pendapatan +${formatRupiah(res.sale?.revenue ?? 0)}`
      );
      if (res.tradingJustCompleted) {
        ctx.setTradingSubView('report');
      }
      ctx.onRerender();
    });

    actionRow.append(qtyWrap, btnSell);
    card.append(actionRow);
    buyersGrid.append(card);
  });

  container.append(buyersGrid);
}

function renderBusinessReportPanel(
  container: HTMLElement,
  state: PasarEconomyState,
  ctx: Paket3UiContext
): void {
  const { trading } = state;
  const servedCount = ctx.economy.getServedBuyerCount();
  const remainingKioskUnits = ctx.economy.getTotalKioskUnits();

  // Ringkasan Laporan Usaha Kios (Section D.7)
  const reportCard = el('div', 'mq05d-panel-box');
  reportCard.append(el('h3', 'mq05d-panel-title', '📊 LAPORAN USAHA KIOS PEDAGANG CILIK'));

  const metrics = el('div', 'mq05d-complete-metrics mq05f-report-metrics');
  metrics.append(
    makeMetricCard('Modal Barang Terjual (HPP)', formatRupiah(trading.totalCogs)),
    makeMetricCard('Total Pendapatan', formatRupiah(trading.totalRevenue)),
    makeMetricCard('Keuntungan Kotor', formatRupiah(trading.totalGrossProfit)),
    makeMetricCard('Transaksi Selesai', `${servedCount} / 4 Pembeli`),
    makeMetricCard('Jumlah Barang Terjual', `${trading.totalUnitsSold} satuan`),
    makeMetricCard('Stok Kios Tersisa', `${remainingKioskUnits} satuan`),
    makeMetricCard('Saldo Dompet Kini', formatRupiah(state.balance))
  );
  reportCard.append(metrics);

  // Riwayat Penjualan Aktual
  if (trading.salesHistory.length === 0) {
    reportCard.append(
      el(
        'div',
        'mq05d-cart-empty',
        'Belum ada transaksi penjualan. Buka sub-tab Layani Pembeli untuk melayani 4 pembeli di kiosmu.'
      )
    );
  } else {
    const list = el('div', 'mq05d-history-list');
    trading.salesHistory.forEach((sale, idx) => {
      const row = el('div', 'mq05d-history-card');
      const head = el('div', 'mq05d-history-head');
      head.append(
        el('strong', undefined, `${idx + 1}. ${sale.buyerName}`),
        el('span', 'mq05f-sale-rev', `+${formatRupiah(sale.revenue)}`)
      );
      row.append(
        head,
        el(
          'div',
          'mq05d-history-items',
          `${sale.itemName} (${sale.unit}) ×${sale.qty} • Harga Jual ${formatRupiah(sale.unitSellPrice)} • Modal ${formatRupiah(sale.unitCost)} • Keuntungan Kotor +${formatRupiah(sale.grossProfit)}`
        ),
        el(
          'div',
          'mq05d-history-balance',
          `Dompet Sebelum: ${formatRupiah(sale.balanceBefore)} → Sesudah: ${formatRupiah(sale.balanceAfter)}`
        )
      );
      list.append(row);
    });
    reportCard.append(list);
  }
  container.append(reportCard);

  // Refleksi IPS Pasca Perdagangan (Section F.1) — tampil saat 4/4 pembeli selesai
  if (trading.missionStatus === 'COMPLETED') {
    const reflBox = el('div', 'mq05d-panel-box mq05f-reflection-box');
    reflBox.append(
      el('h3', 'mq05d-panel-title', '💡 REFLEKSI IPS — PENETAPAN HARGA & KEUNTUNGAN'),
      el('p', 'mq05f-refl-q', TRADING_IPS_REFLECTION.question)
    );

    const optList = el('div', 'mq05f-refl-options');
    TRADING_IPS_REFLECTION.options.forEach((optText, idx) => {
      const isPicked = trading.reflectionChoiceIndex === idx;
      const isSolvedCorrect = trading.reflectionAnswered && idx === TRADING_IPS_REFLECTION.correctIndex;
      const btn = el(
        'button',
        `mq05f-refl-btn ${isPicked ? 'is-picked' : ''} ${isSolvedCorrect ? 'is-correct' : ''}`,
        optText
      );
      btn.type = 'button';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const res = ctx.economy.submitTradingReflection(idx);
        ctx.setTradingReflectionFeedback({
          kind: res.correct ? 'ok' : 'err',
          text: res.feedback
        });
        if (res.correct) ctx.onPlayChime();
        ctx.onRerender();
      });
      optList.append(btn);
    });
    reflBox.append(optList);

    if (trading.reflectionAnswered) {
      reflBox.append(
        el('div', 'mq05f-buyer-fb is-ok', `✅ ${TRADING_IPS_REFLECTION.feedbackCorrect}`)
      );
    } else if (ctx.tradingReflectionFeedback) {
      reflBox.append(
        el(
          'div',
          `mq05f-buyer-fb ${ctx.tradingReflectionFeedback.kind === 'ok' ? 'is-ok' : 'is-err'}`,
          ctx.tradingReflectionFeedback.text
        )
      );
    }

    container.append(reflBox);
  }
}

/**
 * Merender tab 🚚 MISI DISTRIBUSI (BUILD 0.5G) — 4 Paket Khusus, Status Bawaan, & Refleksi IPS.
 */
export function renderDistributionTabView(
  container: HTMLElement,
  state: PasarEconomyState,
  ctx: Paket3UiContext
): void {
  const { distribution, trading } = state;
  const deliveredCount = ctx.economy.getDeliveredPackageCount();

  if (distribution.missionStatus === 'LOCKED') {
    const locked = el('div', 'mq05d-alert is-info');
    locked.append(
      el('strong', undefined, '🔒 Misi Distribusi Belum Terbuka'),
      el(
        'p',
        undefined,
        trading.missionStatus === 'COMPLETED'
          ? 'Temui Petugas Distribusi di Zona 5 untuk memulai Misi Distribusi.'
          : 'Selesaikan Misi Pedagang Cilik (layani 4/4 pembeli di Kios Pedagang Cilik) terlebih dahulu untuk membuka Misi Distribusi.'
      )
    );
    container.append(locked);
    return;
  }

  if (distribution.missionStatus === 'AVAILABLE') {
    const avail = el('div', 'mq05d-alert is-info');
    avail.append(
      el('strong', undefined, '🚚 Misi Distribusi Siap Dimulai!'),
      el(
        'p',
        undefined,
        'Temui Petugas Distribusi di Zona 5 (Area Grosir & Distribusi) untuk menerima tugas menyalurkan 4 paket pasokan ke zona-zona Pasar Murakata.'
      )
    );
    container.append(avail);
    return;
  }

  // Banner Penyelesaian Misi Distribusi (Section E.5)
  if (distribution.missionStatus === 'COMPLETED') {
    const completeBanner = el('div', 'mq05d-complete-banner');
    completeBanner.append(
      el('div', 'mq05d-complete-badge', '🚚 MISI DISTRIBUSI • PAKET TERKIRIM: 4/4'),
      el('h2', 'mq05d-complete-title', 'SELAMAT! MISI DISTRIBUSI SELESAI!'),
      el(
        'p',
        'mq05d-complete-desc',
        'Keempat paket pasokan berhasil kamu salurkan ke zona tujuan dengan tepat! Distribusi adalah kegiatan menyalurkan barang dari produsen atau pemasok ke pedagang dan konsumen agar kebutuhan masyarakat selalu tersedia.'
      )
    );
    container.append(completeBanner);
  } else {
    const progressStrip = el('div', 'mq05d-budget-strip');
    const carried = distribution.carryingPackageId
      ? getDistributionPackageById(distribution.carryingPackageId)
      : null;
    progressStrip.append(
      makeMetricCard('Misi Distribusi', `PAKET TERKIRIM: ${deliveredCount}/4`),
      makeMetricCard('Status Bawaan', carried ? carried.name : 'Tidak membawa paket'),
      makeMetricCard('Tujuan Aktif', carried ? carried.targetZoneName.split('(')[0].trim() : 'Ambil di Gudang Zona 5')
    );
    container.append(progressStrip);

    const ruleNote = el('div', 'mq05d-alert is-info');
    ruleNote.append(
      el('strong', undefined, 'Aturan Pengantaran Paket Distribusi'),
      el(
        'p',
        undefined,
        carried
          ? `Kamu sedang membawa ${carried.name}. Antar paket ini langsung ke penanda cahaya di ${carried.targetZoneName}, lalu tekan INTERAKSI. Paket distribusi hanya boleh dibawa 1 per perjalanan dan tidak mengubah saldo maupun barang daganganmu.`
          : 'Berjalanlah ke area Loading Bay / Gudang di Zona 5 (sisi kanan Meja Transaksi), dekati salah satu dari 4 peti paket berwarna, lalu tekan INTERAKSI untuk mengambil 1 paket.'
      )
    );
    container.append(ruleNote);
  }

  // Daftar 4 Paket Distribusi Khusus
  const pkgGrid = el('div', 'mq05d-mission-grid');
  DISTRIBUTION_PACKAGES.forEach((pkg) => {
    const isDelivered = distribution.deliveredPackages[pkg.id] === true;
    const isCarrying = distribution.carryingPackageId === pkg.id;
    const card = el(
      'div',
      `mq05d-mission-card ${isDelivered ? 'is-done' : ''} ${isCarrying ? 'mq05f-carrying-card' : ''}`
    );

    const head = el('div', 'mq05d-mission-card-head');
    const left = el('div');
    left.append(
      el('div', 'mq05d-mission-loc-name', `${pkg.order}. ${pkg.name}`),
      el('div', 'mq05d-mission-loc-sub', `Tujuan: ${pkg.targetZoneName}`)
    );
    const statusChip = el(
      'span',
      `mq05d-status-chip ${isDelivered ? 'is-done' : 'is-pending'}`,
      isDelivered ? '✓ TERKIRIM' : isCarrying ? '📦 SEDANG DIBAWA' : 'DI GUDANG ZONA 5'
    );
    head.append(left, statusChip);
    card.append(head, el('div', 'mq05d-mission-quote', pkg.description));
    pkgGrid.append(card);
  });
  container.append(pkgGrid);

  // Refleksi IPS Pasca Distribusi + Ringkasan Konsep IPS (Section F.2 & F.3)
  if (distribution.missionStatus === 'COMPLETED') {
    const reflBox = el('div', 'mq05d-panel-box mq05f-reflection-box');
    reflBox.append(
      el('h3', 'mq05d-panel-title', '💡 REFLEKSI IPS — PENTINGNYA DISTRIBUSI'),
      el('p', 'mq05f-refl-q', DISTRIBUTION_IPS_REFLECTION.question)
    );

    const optList = el('div', 'mq05f-refl-options');
    DISTRIBUTION_IPS_REFLECTION.options.forEach((optText, idx) => {
      const isPicked = distribution.reflectionChoiceIndex === idx;
      const isSolvedCorrect =
        distribution.reflectionAnswered && idx === DISTRIBUTION_IPS_REFLECTION.correctIndex;
      const btn = el(
        'button',
        `mq05f-refl-btn ${isPicked ? 'is-picked' : ''} ${isSolvedCorrect ? 'is-correct' : ''}`,
        optText
      );
      btn.type = 'button';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const res = ctx.economy.submitDistributionReflection(idx);
        ctx.setDistributionReflectionFeedback({
          kind: res.correct ? 'ok' : 'err',
          text: res.feedback
        });
        if (res.correct) ctx.onPlayChime();
        ctx.onRerender();
      });
      optList.append(btn);
    });
    reflBox.append(optList);

    if (distribution.reflectionAnswered) {
      reflBox.append(
        el('div', 'mq05f-buyer-fb is-ok', `✅ ${DISTRIBUTION_IPS_REFLECTION.feedbackCorrect}`)
      );
    } else if (ctx.distributionReflectionFeedback) {
      reflBox.append(
        el(
          'div',
          `mq05f-buyer-fb ${ctx.distributionReflectionFeedback.kind === 'ok' ? 'is-ok' : 'is-err'}`,
          ctx.distributionReflectionFeedback.text
        )
      );
    }

    const conceptsCard = el('div', 'mq05d-panel-box');
    conceptsCard.append(el('h3', 'mq05d-panel-title', '📘 RINGKASAN KONSEP IPS — EKONOMI PASAR MURAKATA'));
    const ul = el('ul', 'mq05f-concept-list');
    IPS_KEY_CONCEPTS.forEach((line) => {
      ul.append(el('li', undefined, line));
    });
    conceptsCard.append(ul);

    container.append(reflBox, conceptsCard);
  }
}
