import { formatRupiah, type PasarEconomyManager, type PasarEconomyState } from './pasarEconomy';
import {
  CLEANUP_DECISION_CHALLENGE,
  CLEANUP_MISSION_DIALOG,
  ECONOMY_UNDERSTANDING_QUESTIONS,
  PASAR_REFLECTION_PROMPTS,
  PASAR_TRASH_ITEMS,
  TRASH_CATEGORIES,
  countCollectedTrash,
  countSolvedEconomyQuestions,
  countSortedTrash,
  getTrashCategorySpec,
  type EconomyQuestionId,
  type PasarTrashId
} from './pasarPaket4';

export interface Paket4UiContext {
  economy: PasarEconomyManager;
  getPlayerName: () => string;
  selectedTrashId: PasarTrashId | null;
  sortingFeedback: { kind: 'ok' | 'err'; text: string } | null;
  cleanupChallengeFeedback: { kind: 'ok' | 'err'; text: string } | null;
  economyQuestionFeedback: Record<EconomyQuestionId, { kind: 'ok' | 'err'; text: string } | null>;
  reflectionDraft: [string, string, string];
  reflectionDraftLoaded: boolean;
  reflectionSavedBanner: string | null;
  setSelectedTrashId: (id: PasarTrashId | null) => void;
  setSortingFeedback: (fb: { kind: 'ok' | 'err'; text: string } | null) => void;
  setCleanupChallengeFeedback: (fb: { kind: 'ok' | 'err'; text: string } | null) => void;
  setEconomyQuestionFeedback: (
    qId: EconomyQuestionId,
    fb: { kind: 'ok' | 'err'; text: string } | null
  ) => void;
  setReflectionDraftValue: (index: 0 | 1 | 2, value: string) => void;
  syncReflectionDraftFromState: (values: [string, string, string]) => void;
  setReflectionSavedBanner: (msg: string | null) => void;
  onSwitchToResultTab: () => void;
  onPlayChime: () => void;
  onShowToast: (msg: string) => void;
  onCelebrateClean: () => void;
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

/**
 * TAB BUILD 0.5H — MISI PASAR BERSIH DAN TERTIB
 * Alur berurutan:
 * 1. Pengumpulan 6 sampah 3D di 4 zona pasar (SAMPAH TERKUMPUL: X/6)
 * 2. Pemilahan manual 6 sampah ke 3 kategori: ORGANIK, PLASTIK, KERTAS (SAMPAH TERPILAH: Y/6)
 * 3. Tantangan Keputusan Kebersihan Pasar (A/B/C/D dengan umpan balik edukatif)
 */
export function renderCleanupTabView(
  container: HTMLElement,
  state: PasarEconomyState,
  ctx: Paket4UiContext
): void {
  const cleanup = state.cleanup;
  const collectedCount = countCollectedTrash(cleanup);
  const sortedCount = countSortedTrash(cleanup);
  const totalTrash = PASAR_TRASH_ITEMS.length;

  // Banner Header
  const banner = el('div', 'mq05d-loc-banner mq05h-clean-banner');
  const left = el('div', 'mq05d-loc-banner-left');
  left.append(
    el('div', 'mq05d-loc-zone', 'BUILD 0.5H • MISI PASAR BERSIH DAN TERTIB'),
    el('div', 'mq05d-loc-prompt', `“${CLEANUP_MISSION_DIALOG}”`),
    el(
      'div',
      'mq05d-loc-budget',
      'Tahap: 1) Kumpulkan 6 sampah di 4 zona pasar → 2) Pilah ke Organik/Plastik/Kertas → 3) Jawab tantangan kebersihan.'
    )
  );
  const right = el('div', 'mq05d-loc-banner-right');
  const statusText =
    cleanup.missionStatus === 'COMPLETED'
      ? '✓ PASAR BERSIH SELESAI'
      : cleanup.missionStatus === 'ACTIVE'
        ? `TERKUMPUL ${collectedCount}/${totalTrash} • TERPILAH ${sortedCount}/${totalTrash}`
        : cleanup.missionStatus === 'AVAILABLE'
          ? 'SIAP DIMULAI'
          : 'TERKUNCI';
  right.append(
    el(
      'span',
      `mq05d-status-chip ${cleanup.missionStatus === 'COMPLETED' ? 'is-done' : 'is-pending'}`,
      statusText
    )
  );
  banner.append(left, right);
  container.append(banner);

  if (cleanup.missionStatus === 'LOCKED') {
    const lockBox = el('div', 'mq05d-alert is-warn');
    lockBox.append(
      el('strong', undefined, 'Misi Pasar Bersih Masih Terkunci'),
      el(
        'p',
        undefined,
        'Selesaikan Misi Distribusi (4/4 paket terkirim) terlebih dahulu. Setelah itu, temui Penjaga Pasar di Zona 1 untuk membuka Misi Pasar Bersih!'
      )
    );
    container.append(lockBox);
    return;
  }

  if (cleanup.missionStatus === 'AVAILABLE') {
    const availBox = el('div', 'mq05d-panel-box');
    availBox.append(
      el('h3', 'mq05d-panel-title', '♻️ SIAP MENJAGA KEBERSIHAN PASAR MURAKATA?'),
      el(
        'p',
        'mq05d-compare-context',
        'Kamu bisa memulai Misi Pasar Bersih sekarang atau berbicara dengan Penjaga Pasar di Zona 1 (Gerbang Pasar). Setelah aktif, 6 objek sampah akan muncul di empat zona pasar untuk kamu kumpulkan dan pilah.'
      )
    );
    const startBtn = el('button', 'mq04a-btn mq04a-btn-accept', '♻️ TERIMA & MULAI MISI PASAR BERSIH');
    startBtn.type = 'button';
    startBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const res = ctx.economy.startCleanupMission();
      if (res.ok) {
        ctx.onPlayChime();
        ctx.onShowToast('♻️ Misi Pasar Bersih dimulai! Kumpulkan 6 sampah di 4 zona pasar.');
        ctx.onRerender();
      } else if (res.error) {
        ctx.onShowToast(res.error);
      }
    });
    availBox.append(startBtn);
    container.append(availBox);
    return;
  }

  // Ringkasan 3 indikator progres utama
  const statsRow = el('div', 'mq05h-clean-stats');
  const makeStat = (label: string, val: string, done: boolean): HTMLElement => {
    const c = el('div', `mq05h-clean-stat-card ${done ? 'is-done' : ''}`);
    c.append(el('span', 'mq05h-stat-label', label), el('strong', 'mq05h-stat-val', val));
    return c;
  };
  statsRow.append(
    makeStat('SAMPAH TERKUMPUL', `${collectedCount}/${totalTrash}`, collectedCount === totalTrash),
    makeStat('SAMPAH TERPILAH', `${sortedCount}/${totalTrash}`, sortedCount === totalTrash),
    makeStat(
      'TANTANGAN KEPUTUSAN',
      cleanup.challengeSolved ? 'BENAR ✓' : 'BELUM',
      cleanup.challengeSolved
    )
  );
  container.append(statsRow);

  // =========================================================================
  // TAHAP 1: DAFTAR 6 OBJEK SAMPAH PASAR (PENGUMPULAN)
  // =========================================================================
  const collectBox = el('div', 'mq05d-panel-box');
  const collectHead = el('div', 'mq05d-panel-head');
  collectHead.append(
    el('h3', 'mq05d-panel-title', `1. PENGUMPULAN SAMPAH PASAR (${collectedCount}/${totalTrash})`),
    el(
      'span',
      'mq05d-panel-subtag',
      collectedCount === totalTrash
        ? 'Semua sampah terkumpul!'
        : 'Dekati sampah di dunia 3D lalu tekan INTERACT'
    )
  );
  collectBox.append(collectHead);

  const trashGrid = el('div', 'mq05h-trash-list-grid');
  PASAR_TRASH_ITEMS.forEach((item) => {
    const isCollected = cleanup.collectedTrash[item.id];
    const isSorted = cleanup.sortedTrash[item.id];
    const card = el(
      'div',
      `mq05h-trash-card ${isSorted ? 'is-sorted' : isCollected ? 'is-collected' : ''}`
    );
    card.append(
      el('div', 'mq05h-trash-name', `${item.order}. ${item.name}`),
      el('div', 'mq05h-trash-zone', item.zoneLabel),
      el('div', 'mq05h-trash-desc', item.description),
      el(
        'span',
        `mq05d-status-chip ${isCollected ? 'is-done' : 'is-pending'}`,
        isSorted
          ? `✓ TERPILAH (${getTrashCategorySpec(item.category).label})`
          : isCollected
            ? '✓ TERKUMPUL (SIAP PILAH)'
            : '○ BELUM DIAMBIL'
      )
    );
    trashGrid.append(card);
  });
  collectBox.append(trashGrid);
  container.append(collectBox);

  // =========================================================================
  // TAHAP 2: PEMILAHAN SAMPAH KE 3 KATEGORI (AKTIF SETELAH 6/6 TERKUMPUL)
  // =========================================================================
  if (collectedCount === totalTrash) {
    const sortBox = el('div', 'mq05d-panel-box mq05h-sort-box');
    const sortHead = el('div', 'mq05d-panel-head');
    sortHead.append(
      el('h3', 'mq05d-panel-title', `2. PEMILAHAN SAMPAH (${sortedCount}/${totalTrash})`),
      el('span', 'mq05d-panel-subtag', 'Pilih item sampah, lalu ketuk kategori tempat sampah yang tepat')
    );
    sortBox.append(sortHead);

    const unsortedItems = PASAR_TRASH_ITEMS.filter((it) => !cleanup.sortedTrash[it.id]);

    if (unsortedItems.length === 0) {
      const doneSort = el('div', 'mq04b-feedback visible correct');
      doneSort.append(
        el('div', 'mq04b-feedback-title', '✓ Seluruh 6/6 Sampah Berhasil Dipilah dengan Tepat!'),
        el(
          'div',
          undefined,
          'Setiap sampah organik, plastik, dan kertas sudah masuk ke tempat sampah yang sesuai. Lanjutkan ke Tantangan Keputusan Kebersihan di bawah.'
        )
      );
      sortBox.append(doneSort);
    } else {
      // Pastikan ada 1 item aktif yang dipilih pemain (default: item belum terpilah pertama)
      let activeItem = unsortedItems.find((it) => it.id === ctx.selectedTrashId) ?? unsortedItems[0];
      if (ctx.selectedTrashId !== activeItem.id) {
        ctx.setSelectedTrashId(activeItem.id);
      }

      // Daftar pil pilihan item belum terpilah
      const pickerWrap = el('div', 'mq05h-unsorted-picker');
      unsortedItems.forEach((item) => {
        const isSel = item.id === activeItem.id;
        const btn = el(
          'button',
          `mq05h-trash-pick-btn ${isSel ? 'is-selected' : ''}`,
          `${isSel ? '▶ ' : ''}${item.name}`
        );
        btn.type = 'button';
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          ctx.setSelectedTrashId(item.id);
          ctx.setSortingFeedback(null);
          ctx.onRerender();
        });
        pickerWrap.append(btn);
      });
      sortBox.append(pickerWrap);

      // Kartu fokus item aktif yang sedang dipilah
      const activeCard = el('div', 'mq05h-active-trash-panel');
      activeCard.append(
        el('div', 'mq05h-active-label', 'SAMPAH YANG AKAN DIPILAH:'),
        el('strong', 'mq05h-active-name', activeItem.name),
        el('div', 'mq05h-active-desc', `${activeItem.description} (${activeItem.zoneLabel})`)
      );
      sortBox.append(activeCard);

      // 3 Tombol Besar Tempat Sampah (PID-Friendly)
      const binsRow = el('div', 'mq05h-bins-row');
      TRASH_CATEGORIES.forEach((cat) => {
        const binBtn = el('button', `mq05h-bin-btn is-${cat.id}`);
        binBtn.type = 'button';
        binBtn.append(
          el('span', 'mq05h-bin-icon', cat.icon),
          el('strong', 'mq05h-bin-title', cat.label),
          el('span', 'mq05h-bin-hint', cat.shortLabel === 'Organik' ? 'Sisa sayur & makanan' : cat.shortLabel === 'Plastik' ? 'Botol & kemasan plastik' : 'Kertas & kardus bekas')
        );
        binBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const res = ctx.economy.sortPasarTrash(activeItem.id, cat.id);
          ctx.setSortingFeedback({
            kind: res.correct ? 'ok' : 'err',
            text: res.feedback
          });
          if (res.correct) {
            ctx.onPlayChime();
            const nextUnsorted = PASAR_TRASH_ITEMS.find(
              (it) => it.id !== activeItem.id && !ctx.economy.getState().cleanup.sortedTrash[it.id]
            );
            ctx.setSelectedTrashId(nextUnsorted ? nextUnsorted.id : null);
            if (res.allSorted) {
              ctx.onShowToast('♻️ Hebat! 6/6 sampah terpilah benar! Jawab tantangan keputusan kebersihan.');
            }
          }
          ctx.onRerender();
        });
        binsRow.append(binBtn);
      });
      sortBox.append(binsRow);

      if (ctx.sortingFeedback) {
        const fb = el(
          'div',
          `mq04b-feedback visible ${ctx.sortingFeedback.kind === 'ok' ? 'correct' : 'wrong'}`
        );
        fb.append(
          el(
            'div',
            'mq04b-feedback-title',
            ctx.sortingFeedback.kind === 'ok' ? '✓ Pemilahan Tepat!' : '⚠ Belum Tepat — Coba Pilah Lagi'
          ),
          el('div', undefined, ctx.sortingFeedback.text)
        );
        sortBox.append(fb);
      }
    }

    // Ringkasan isi 3 tempat sampah terpilah
    const sortedSummary = el('div', 'mq05h-bins-summary');
    TRASH_CATEGORIES.forEach((cat) => {
      const itemsInBin = PASAR_TRASH_ITEMS.filter(
        (it) => it.category === cat.id && cleanup.sortedTrash[it.id]
      );
      const col = el('div', `mq05h-bin-summary-col is-${cat.id}`);
      col.append(
        el('div', 'mq05h-bin-sum-head', `${cat.icon} ${cat.label} (${itemsInBin.length}/2)`),
        el(
          'div',
          'mq05h-bin-sum-body',
          itemsInBin.length > 0 ? itemsInBin.map((i) => `• ${i.name}`).join('\n') : 'Belum ada isi'
        )
      );
      sortedSummary.append(col);
    });
    sortBox.append(sortedSummary);

    container.append(sortBox);
  }

  // =========================================================================
  // TAHAP 3: TANTANGAN KEPUTUSAN KEBERSIHAN (AKTIF SETELAH 6/6 TERPILAH)
  // =========================================================================
  if (sortedCount === totalTrash) {
    const chalBox = el('div', 'mq05d-panel-box mq05h-challenge-box');
    const chalHead = el('div', 'mq05d-panel-head');
    chalHead.append(
      el('h3', 'mq05d-panel-title', '3. TANTANGAN KEPUTUSAN KEBERSIHAN PASAR'),
      el(
        'span',
        `mq05d-status-chip ${cleanup.challengeSolved ? 'is-done' : 'is-pending'}`,
        cleanup.challengeSolved ? '✓ TERJAWAB BENAR' : 'WAJIB DIJAWAB'
      )
    );
    chalBox.append(chalHead);
    chalBox.append(el('p', 'mq05d-quiz-question', CLEANUP_DECISION_CHALLENGE.question));

    const optList = el('div', 'mq05d-compare-quality-list');
    CLEANUP_DECISION_CHALLENGE.options.forEach((optText, idx) => {
      const isChosen = cleanup.challengeChoiceIndex === idx;
      const isCorrectOpt = cleanup.challengeSolved && idx === CLEANUP_DECISION_CHALLENGE.correctIndex;
      const btn = el(
        'button',
        `mq05d-choice-btn is-full ${isCorrectOpt ? 'is-active' : isChosen ? 'is-active' : ''}`,
        optText
      );
      btn.type = 'button';
      btn.disabled = cleanup.challengeSolved;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const res = ctx.economy.submitCleanupChallenge(idx);
        ctx.setCleanupChallengeFeedback({
          kind: res.correct ? 'ok' : 'err',
          text: res.feedback
        });
        if (res.correct) {
          ctx.onPlayChime();
          if (res.cleanupJustCompleted) {
            ctx.onCelebrateClean();
            ctx.onShowToast(
              '✨ Misi Pasar Bersih selesai! Pasar kini bersih & asri. Lanjut ke Evaluasi & Hasil Akhir!'
            );
          }
        }
        ctx.onRerender();
      });
      optList.append(btn);
    });
    chalBox.append(optList);

    if (cleanup.challengeSolved) {
      const doneFb = el('div', 'mq04b-feedback visible correct');
      doneFb.append(
        el('div', 'mq04b-feedback-title', '✨ Pasar Murakata Kini Bersih, Sehat, dan Nyaman!'),
        el('div', undefined, CLEANUP_DECISION_CHALLENGE.feedbackCorrect)
      );
      chalBox.append(doneFb);

      const nextBtn = el(
        'button',
        'mq04a-btn mq04a-btn-accept mq05h-next-eval-btn',
        '🏆 LANJUT KE EVALUASI PEMAHAMAN EKONOMI & HASIL AKHIR ▶'
      );
      nextBtn.type = 'button';
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        ctx.onPlayChime();
        ctx.onSwitchToResultTab();
      });
      chalBox.append(nextBtn);
    } else if (ctx.cleanupChallengeFeedback) {
      const fb = el(
        'div',
        `mq04b-feedback visible ${ctx.cleanupChallengeFeedback.kind === 'ok' ? 'correct' : 'wrong'}`
      );
      fb.append(
        el(
          'div',
          'mq04b-feedback-title',
          ctx.cleanupChallengeFeedback.kind === 'ok' ? '✓ Keputusan Tepat!' : '⚠ Kurang Tepat — Coba Lagi!'
        ),
        el('div', undefined, ctx.cleanupChallengeFeedback.text)
      );
      chalBox.append(fb);
    }

    container.append(chalBox);
  }
}

/**
 * TAB BUILD 0.5I — EVALUASI PEMAHAMAN EKONOMI (10 POIN), LAYAR HASIL AKHIR PASAR MURAKATA,
 * 5 BADGE PENGHARGAAN, DAN 3 REFLEKSI PEMBELAJARAN IPS.
 * Sepenuhnya terpisah dari Layar Hasil Meratus (BUILD 0.4I).
 */
export function renderPasarResultTabView(
  container: HTMLElement,
  state: PasarEconomyState,
  ctx: Paket4UiContext
): void {
  const playerName = ctx.getPlayerName();
  const summary = ctx.economy.getPasarFinalSummary(playerName);
  const cleanupDone = state.cleanup.missionStatus === 'COMPLETED';
  const ecoSolved = countSolvedEconomyQuestions(state.finalEval);

  // Sinkronkan draft refleksi dari state persisten saat pertama dibuka
  if (!ctx.reflectionDraftLoaded) {
    ctx.syncReflectionDraftFromState(summary.reflections);
  }

  // Jika Misi Pasar Bersih belum selesai, tampilkan prasyarat secara jujur (Layar Hasil tidak boleh terbuka sebelum waktunya!)
  if (!cleanupDone) {
    const gateBox = el('div', 'mq05d-alert is-warn');
    gateBox.append(
      el('strong', undefined, 'Layar Hasil Akhir Pasar Murakata Belum Terbuka'),
      el(
        'p',
        undefined,
        'Selesaikan seluruh misi Pasar Murakata secara berurutan (Belanja Cerdas → Pedagang Cilik → Distribusi → Pasar Bersih) terlebih dahulu untuk membuka Evaluasi Pemahaman Ekonomi dan Layar Hasil Akhir.'
      )
    );
    container.append(gateBox);

    const statusPanel = el('div', 'mq05d-panel-box');
    statusPanel.append(el('h3', 'mq05d-panel-title', '📋 STATUS PROGRES RANGKAIAN MISI PASAR MURAKATA'));
    const list = el('div', 'mq05h-mission-status-list');
    summary.missions.forEach((m) => {
      const row = el('div', `mq05h-mission-row ${m.done ? 'is-done' : ''}`);
      row.append(
        el('span', 'mq05h-mission-name', `${m.done ? '✓' : '○'} ${m.label}`),
        el('strong', 'mq05h-mission-badge', m.statusText)
      );
      list.append(row);
    });
    statusPanel.append(list);
    container.append(statusPanel);
    return;
  }

  // =========================================================================
  // BAGIAN 1: EVALUASI PEMAHAMAN EKONOMI (2 PERTANYAAN × 5 POIN = 10 POIN)
  // =========================================================================
  const quizBox = el('div', 'mq05d-panel-box mq05h-eco-quiz-box');
  const quizHead = el('div', 'mq05d-panel-head');
  quizHead.append(
    el(
      'h3',
      'mq05d-panel-title',
      `📘 EVALUASI PEMAHAMAN EKONOMI (${ecoSolved}/${ECONOMY_UNDERSTANDING_QUESTIONS.length} SELESAI • MAKS 10 POIN)`
    ),
    el(
      'span',
      `mq05d-status-chip ${ecoSolved === ECONOMY_UNDERSTANDING_QUESTIONS.length ? 'is-done' : 'is-pending'}`,
      ecoSolved === ECONOMY_UNDERSTANDING_QUESTIONS.length ? '✓ 10/10 POIN' : 'JAWAB KEDUA SOAL'
    )
  );
  quizBox.append(quizHead);

  ECONOMY_UNDERSTANDING_QUESTIONS.forEach((q) => {
    const qState = state.finalEval.economyQuestions[q.id];
    const qBlock = el('div', `mq05h-eco-q-block ${qState.solved ? 'is-solved' : ''}`);
    qBlock.append(
      el(
        'div',
        'mq05h-eco-q-title',
        `Pertanyaan ${q.order} (${q.points} Poin): ${q.question}`
      )
    );

    const optWrap = el('div', 'mq05d-compare-quality-list');
    q.options.forEach((optText, idx) => {
      const isSelected = qState.choiceIndex === idx;
      const isSolvedCorrect = qState.solved && idx === q.correctIndex;
      const btn = el(
        'button',
        `mq05d-choice-btn is-full ${isSolvedCorrect ? 'is-active' : isSelected ? 'is-active' : ''}`,
        optText
      );
      btn.type = 'button';
      btn.disabled = qState.solved;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const res = ctx.economy.submitEconomyQuestion(q.id, idx);
        ctx.setEconomyQuestionFeedback(q.id, {
          kind: res.correct ? 'ok' : 'err',
          text: res.feedback
        });
        if (res.correct) {
          ctx.onPlayChime();
          if (res.allPasarJustCompleted) {
            ctx.onCelebrateClean();
            ctx.onShowToast(
              '🏆 Selamat! Seluruh petualangan Pasar Murakata selesai! Lihat skor & 5 badge penghargaanmu.'
            );
          }
        }
        ctx.onRerender();
      });
      optWrap.append(btn);
    });
    qBlock.append(optWrap);

    if (qState.solved) {
      const okFb = el('div', 'mq04b-feedback visible correct');
      okFb.append(
        el('div', 'mq04b-feedback-title', `✓ Tepat! (+${q.points} Poin Pemahaman Ekonomi)`),
        el('div', undefined, q.feedbackCorrect)
      );
      qBlock.append(okFb);
    } else if (ctx.economyQuestionFeedback[q.id]) {
      const fbData = ctx.economyQuestionFeedback[q.id]!;
      const errFb = el('div', `mq04b-feedback visible ${fbData.kind === 'ok' ? 'correct' : 'wrong'}`);
      errFb.append(
        el('div', 'mq04b-feedback-title', fbData.kind === 'ok' ? '✓ Benar!' : '⚠ Belum Tepat — Coba Lagi'),
        el('div', undefined, fbData.text)
      );
      qBlock.append(errFb);
    }

    quizBox.append(qBlock);
  });

  if (!summary.allMissionsComplete) {
    const waitNote = el('div', 'mq05d-alert is-warn');
    waitNote.append(
      el('strong', undefined, 'Jawab Kedua Pertanyaan Pemahaman Ekonomi untuk Membuka Layar Hasil Akhir'),
      el(
        'p',
        undefined,
        'Setelah kedua soal pemahaman ekonomi di atas terjawab dengan benar, Layar Hasil Akhir Pasar Murakata (Skor 100 Poin, 5 Badge Penghargaan, dan Refleksi Pembelajaran IPS) akan langsung terbuka di bawah ini.'
      )
    );
    container.append(quizBox, waitNote);
    return;
  }

  // =========================================================================
  // BAGIAN 2: LAYAR HASIL AKHIR PASAR MURAKATA (TERPISAH TOTAL DARI MERATUS)
  // =========================================================================
  const hero = el('div', 'mq05h-result-hero');
  const heroLeft = el('div', 'mq05h-result-hero-left');
  heroLeft.append(
    el('div', 'mq05h-hero-kicker', 'MURAKATA QUEST'),
    el('div', 'mq05h-hero-world', 'PASAR MURAKATA'),
    el('h2', 'mq05h-hero-title', 'PETUALANGAN EKONOMI SELESAI!'),
    el('div', 'mq05h-hero-player', `Pemain: ${summary.playerName}`),
    el('div', 'mq05h-hero-pred', summary.score.predicate)
  );
  const heroScore = el('div', 'mq05h-result-score-ring');
  heroScore.append(
    el('div', 'mq05h-score-big', String(summary.score.totalScore)),
    el('div', 'mq05h-score-denom', `/ ${summary.score.maxScore} POIN`),
    el('div', 'mq05h-score-badge-count', `🏅 ${summary.earnedBadgeCount}/5 Badge`)
  );
  hero.append(heroLeft, heroScore);
  container.append(hero);

  // Rincian 5 Komponen Skor (Total 100 Poin)
  const scoreBox = el('div', 'mq05d-panel-box');
  scoreBox.append(el('h3', 'mq05d-panel-title', '📊 RINCIAN SKOR AKHIR PASAR MURAKATA (MAKSIMUM 100 POIN)'));
  const scoreGrid = el('div', 'mq05h-score-grid');
  summary.score.components.forEach((comp) => {
    const card = el('div', 'mq05h-score-comp-card');
    card.append(
      el('div', 'mq05h-comp-head', `${comp.icon} ${comp.label}`),
      el('div', 'mq05h-comp-pts', `${comp.score} / ${comp.maxScore}`),
      el('div', 'mq05h-comp-detail', comp.detail)
    );
    scoreGrid.append(card);
  });
  scoreBox.append(scoreGrid);
  container.append(scoreBox);

  // 5 Badge Penghargaan Pasar Murakata
  const badgeBox = el('div', 'mq05d-panel-box');
  badgeBox.append(
    el(
      'h3',
      'mq05d-panel-title',
      `🏅 PENGHARGAAN & BADGE PASAR MURAKATA (${summary.earnedBadgeCount}/5 DIPEROLEH)`
    )
  );
  const badgeGrid = el('div', 'mq05h-badges-grid');
  summary.badges.forEach((b) => {
    const card = el('div', `mq05h-badge-card ${b.earned ? 'is-earned' : 'is-locked'}`);
    card.append(
      el('div', 'mq05h-badge-icon', b.spec.icon),
      el('div', 'mq05h-badge-name', b.spec.name),
      el('div', 'mq05h-badge-desc', b.spec.description),
      el(
        'span',
        `mq05d-status-chip ${b.earned ? 'is-done' : 'is-pending'}`,
        b.earned ? '✓ DIPEROLEH' : 'BELUM TERBUKA'
      )
    );
    badgeGrid.append(card);
  });
  badgeBox.append(badgeGrid);
  container.append(badgeBox);

  // Ringkasan Aktivitas Ekonomi, Distribusi, Kebersihan, & Status Misi
  const metricsBox = el('div', 'mq05d-panel-box');
  metricsBox.append(el('h3', 'mq05d-panel-title', '📈 RINGKASAN KEGIATAN EKONOMI & KEBERSIHAN'));
  const metricsGrid = el('div', 'mq05h-metrics-grid');
  const metricPairs: Array<[string, string]> = [
    ['Jumlah Transaksi Perdagangan', `${summary.totalTradingTransactions} Transaksi Pembeli`],
    ['Total Pendapatan Penjualan', formatRupiah(summary.totalTradingRevenue)],
    ['Keuntungan Kotor Aktual', formatRupiah(summary.totalTradingGrossProfit)],
    [
      'Paket Distribusi Terkirim',
      `${summary.deliveredPackagesCount}/${summary.totalPackagesCount} Paket`
    ],
    [
      'Sampah Terkumpul & Terpilah',
      `Terkumpul ${summary.collectedTrashCount}/${summary.totalTrashCount} • Terpilah ${summary.sortedTrashCount}/${summary.totalTrashCount}`
    ],
    ['Saldo Dompet Pasar Akhir', formatRupiah(state.balance)]
  ];
  metricPairs.forEach(([label, val]) => {
    const mCard = el('div', 'mq05h-metric-item');
    mCard.append(el('span', 'mq05h-metric-label', label), el('strong', 'mq05h-metric-val', val));
    metricsGrid.append(mCard);
  });
  metricsBox.append(metricsGrid);

  const missionList = el('div', 'mq05h-mission-status-list');
  summary.missions.forEach((m) => {
    const row = el('div', `mq05h-mission-row ${m.done ? 'is-done' : ''}`);
    row.append(
      el('span', 'mq05h-mission-name', `${m.done ? '✓' : '○'} ${m.label}`),
      el('strong', 'mq05h-mission-badge', m.statusText)
    );
    missionList.append(row);
  });
  metricsBox.append(missionList);
  container.append(metricsBox);

  // =========================================================================
  // BAGIAN 3: REFLEKSI PEMBELAJARAN IPS (3 PERTANYAAN — PERSISTEN, TANPA UBAH SKOR)
  // =========================================================================
  const refBox = el('div', 'mq05d-panel-box mq05h-reflection-box');
  const refHead = el('div', 'mq05d-panel-head');
  refHead.append(
    el('h3', 'mq05d-panel-title', '📝 REFLEKSI PEMBELAJARAN IPS — PASAR MURAKATA'),
    el(
      'span',
      `mq05d-status-chip ${summary.reflectionsSavedAtIso ? 'is-done' : 'is-pending'}`,
      summary.reflectionsSavedAtIso ? '✓ TERSIMPAN' : 'BELUM DISIMPAN'
    )
  );
  refBox.append(refHead);
  refBox.append(
    el(
      'p',
      'mq05d-compare-context',
      'Ketuk contoh jawaban cepat atau tuliskan refleksimu sendiri pada tiga pertanyaan berikut. Refleksi tersimpan pada data Pasar Murakata dan tidak menambah maupun mengurangi skor akhir.'
    )
  );

  PASAR_REFLECTION_PROMPTS.forEach((prompt) => {
    const block = el('div', 'mq05h-ref-block');
    const lbl = el('label', 'mq05h-ref-question', prompt.question);
    lbl.htmlFor = `mq05h-ref-input-${prompt.index}`;

    const chipsRow = el('div', 'mq05h-ref-chips');
    prompt.quickChips.forEach((chipText) => {
      const chipBtn = el('button', 'mq05h-ref-chip', chipText);
      chipBtn.type = 'button';
      chipBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        ctx.setReflectionDraftValue(prompt.index, chipText);
        const ta = document.getElementById(
          `mq05h-ref-input-${prompt.index}`
        ) as HTMLTextAreaElement | null;
        if (ta) ta.value = chipText;
        ctx.onPlayChime();
      });
      chipsRow.append(chipBtn);
    });

    const textarea = el('textarea', 'mq05h-ref-textarea') as HTMLTextAreaElement;
    textarea.id = `mq05h-ref-input-${prompt.index}`;
    textarea.rows = 2;
    textarea.maxLength = 320;
    textarea.placeholder = prompt.placeholder;
    textarea.value = ctx.reflectionDraft[prompt.index] ?? '';
    textarea.addEventListener('input', (e) => {
      e.stopPropagation();
      ctx.setReflectionDraftValue(prompt.index, (e.target as HTMLTextAreaElement).value);
    });

    block.append(lbl, chipsRow, textarea);
    refBox.append(block);
  });

  if (ctx.reflectionSavedBanner) {
    const savedNotice = el('div', 'mq04b-feedback visible correct');
    savedNotice.append(
      el('div', 'mq04b-feedback-title', '✓ Refleksi Pembelajaran Tersimpan'),
      el('div', undefined, ctx.reflectionSavedBanner)
    );
    refBox.append(savedNotice);
  }

  const saveRefBtn = el('button', 'mq04a-btn mq04a-btn-accept', '💾 SIMPAN REFLEKSI PEMBELAJARAN');
  saveRefBtn.type = 'button';
  saveRefBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    ctx.economy.savePasarReflections([
      ctx.reflectionDraft[0],
      ctx.reflectionDraft[1],
      ctx.reflectionDraft[2]
    ]);
    ctx.setReflectionSavedBanner(
      'Jawaban refleksi pembelajaran IPS berhasil disimpan dan tetap aman saat layar ditutup atau dibuka kembali.'
    );
    ctx.onPlayChime();
    ctx.onShowToast('💾 Refleksi pembelajaran Pasar Murakata berhasil disimpan!');
    ctx.onRerender();
  });
  refBox.append(saveRefBtn);
  container.append(refBox);

  // Tampilkan juga ringkasan kuis Pemahaman Ekonomi di bagian bawah sebagai arsip transparan
  container.append(quizBox);
}
