import { useEffect, useRef, useState } from 'react';
import { MurakataQuestGame } from './game/engine';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let game: MurakataQuestGame | null = null;
    try {
      game = new MurakataQuestGame(canvas, (msg) => setWebglError(msg));
      game.startLoop();
    } catch {
      setWebglError(
        'Perangkat atau browser Anda belum mendukung akselerasi WebGL 3D untuk menjalankan MURAKATA QUEST.'
      );
    }

    return () => {
      game?.dispose();
    };
  }, []);

  return (
    <div id="game-container">
      <canvas id="game-canvas" ref={canvasRef} />

      {webglError && (
        <div className="overlay-screen" role="alert">
          <div className="splash-card">
            <h1 className="splash-title">MURAKATA QUEST</h1>
            <div className="splash-subtitle">WEBGL 3D TIDAK TERSEDIA</div>
            <p className="splash-desc">{webglError}</p>
          </div>
        </div>
      )}

      {/* Toast Feedback Container */}
      <div id="toast-container" />

      {/* =================================================================
           HUD LAYER UTAMA
           ================================================================= */}
      <div id="hud-layer">
        {/* Baris Atas */}
        <div className="hud-top">
          {/* Identitas Resmi MURAKATA QUEST */}
          <div className="brand-badge">
            <div className="brand-emblem" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <path
                  d="M2 18L8.5 7L13.5 14L17 9.5L22 18H2Z"
                  fill="#fef08a"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <circle cx="17.5" cy="5.5" r="2.2" fill="#fde047" />
              </svg>
            </div>
            <div className="brand-text">
              <h1>MURAKATA QUEST</h1>
              <p>PETUALANGAN BUMI MURAKATA</p>
              <div className="zone-pill">
                <span id="world-tag" className="world-tag">
                  HUB WORLD
                </span>
                <span className="zone-dot" />
                <span id="zone-label">Alun-Alun Murakata</span>
              </div>
              {/* BUILD 0.4A, 0.4B & 0.4C: HUD Misi & Progres Belajar */}
              <div id="mq04a-mission-hud" className="mq04a-mission-hud" aria-live="polite">
                <span className="mq04a-mission-badge-dot" />
                <span id="mq04a-mission-hud-text">MISI: PENYELAMAT HUTAN MERATUS</span>
                <span id="mq04b-hud-progress" className="mq04b-hud-progress">
                  Literasi: 0/3 • Numerasi: 0/3
                </span>
                <button id="mq04b-hud-start-btn" className="mq04b-hud-start-btn" type="button">
                  MULAI TANTANGAN
                </button>
                <span id="mq04c-hud-group" className="mq04c-hud-group">
                  <span className="mq04c-hud-pill">
                    KUNJUNGAN LOKASI: <strong id="mq04c-hud-visit">0/3</strong>
                  </span>
                  <span className="mq04c-hud-pill">
                    PERTANYAAN: <strong id="mq04c-hud-quiz">0/3</strong>
                  </span>
                  <span className="mq04c-hud-pill">
                    KEPUTUSAN AKHIR: <strong id="mq04c-hud-decision">BELUM SELESAI</strong>
                  </span>
                  <button id="mq04c-hud-btn" className="mq04b-hud-start-btn" type="button">
                    CEK LOKASI
                  </button>
                </span>
              </div>
              {/* BUILD 0.4G: HUD Misi Menjaga Keseimbangan Lingkungan */}
              <div id="mq04g-env-hud" className="mq04g-env-hud" aria-live="polite">
                <span className="mq04g-hud-pill" id="mq04g-g1-pill">
                  🧹 SAMPAH TERKUMPUL: <strong id="mq04g-trash-count">0/5</strong>
                </span>
                <span className="mq04g-hud-pill" id="mq04g-g2-pill">
                  📚 EDUKASI: <strong id="mq04g-g2-status">BELUM</strong>
                </span>
                <span className="mq04g-hud-pill" id="mq04g-g3-pill">
                  🌿 HABITAT: <strong id="mq04g-g3-status">BELUM</strong>
                </span>
                <span className="mq04g-hud-pill done is-hidden" id="mq04g-done-pill">
                  🏆 MISI LINGKUNGAN SELESAI
                </span>
                <button
                  id="mq04g-hud-action-btn"
                  className="mq04b-hud-start-btn is-hidden"
                  type="button"
                >
                  MULAI EDUKASI
                </button>
                <button
                  id="mq04h-hud-status-btn"
                  className="mq04b-hud-start-btn mq04h-hud-status-btn"
                  type="button"
                >
                  🌍 STATUS: RUSAK (0/100)
                </button>
                <button
                  id="mq04i-hud-result-btn"
                  className="mq04b-hud-start-btn mq04i-hud-result-btn is-hidden"
                  type="button"
                >
                  🏆 HASIL PETUALANGAN
                </button>
              </div>
              {/* BUILD 0.5D + 0.5E + 0.5F + 0.5G: HUD Ekonomi, Perdagangan & Distribusi Pasar Murakata */}
              <div id="mq05d-pasar-hud" className="mq05d-pasar-hud is-hidden" aria-live="polite">
                <span className="mq05d-hud-pill is-title">
                  🎯 <strong id="mq05d-hud-title-text">MISI BELANJA CERDAS</strong>
                </span>
                <span className="mq05d-hud-pill is-initial">
                  MODAL: <strong id="mq05d-hud-initial">Rp200.000</strong>
                </span>
                <span className="mq05d-hud-pill is-wallet">
                  💰 SALDO: <strong id="mq05d-hud-wallet">Rp200.000</strong>
                </span>
                <span className="mq05d-hud-pill is-progress">
                  PROGRES: <strong id="mq05d-hud-progress">BELUM MULAI</strong>
                </span>
                <span id="mq05d-hud-carry" className="mq05d-hud-pill is-carry is-hidden" />
                <span id="mq05d-hud-loc-badges" className="mq05d-hud-loc-badges" />
                <button id="mq05d-hud-btn-mission" className="mq05d-hud-btn" type="button">
                  🎯 MISI
                </button>
                <button id="mq05d-hud-btn-inventory" className="mq05d-hud-btn" type="button">
                  🎒 INVENTARIS
                </button>
                <button id="mq05d-hud-btn-history" className="mq05d-hud-btn" type="button">
                  🧾 RIWAYAT
                </button>
                <button id="mq05d-hud-btn-trading" className="mq05d-hud-btn is-hidden" type="button">
                  🏪 KIOS
                </button>
                <button id="mq05d-hud-btn-distribution" className="mq05d-hud-btn is-hidden" type="button">
                  🚚 DISTRIBUSI
                </button>
                <button id="mq05d-hud-btn-cleanup" className="mq05d-hud-btn is-hidden" type="button">
                  ♻️ BERSIH
                </button>
                <button id="mq05d-hud-btn-result" className="mq05d-hud-btn mq05h-hud-result-btn is-hidden" type="button">
                  🏆 HASIL PASAR
                </button>
              </div>
            </div>
          </div>

          {/* Tombol Utilitas & PAUSE di Kanan Atas */}
          <div className="hud-top-right">
            {/* BUILD 0.4J: Kontrol Background Music Khusus Hub World */}
            <div id="hub-music-control" className="hub-music-control">
              <button
                id="btn-hub-music"
                className="top-btn btn-hub-music"
                type="button"
                title="Matikan / Nyalakan Musik Hub World"
                aria-pressed="false"
              >
                <svg
                  id="icon-hub-music-on"
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
                <svg
                  id="icon-hub-music-off"
                  className="is-hidden"
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
                <span className="top-btn-label" id="hub-music-label">
                  MUSIK
                </span>
              </button>

              <button
                id="btn-hub-music-vol-toggle"
                className="top-btn btn-hub-music-vol"
                type="button"
                title="Atur Volume Musik Hub World"
                aria-expanded="false"
                aria-controls="hub-music-popover"
              >
                <span id="hub-music-vol-badge">25%</span>
              </button>

              <div
                id="hub-music-popover"
                className="hub-music-popover is-hidden"
                role="region"
                aria-label="Pengaturan Volume Musik Hub World"
              >
                <div className="hub-music-popover-head">
                  <span className="hub-music-popover-title">MUSIK HUB WORLD</span>
                  <strong id="hub-music-vol-text" className="hub-music-vol-text">
                    25%
                  </strong>
                </div>
                <div className="hub-music-slider-row">
                  <button
                    id="btn-hub-music-down"
                    className="hub-music-step-btn"
                    type="button"
                    aria-label="Kecilkan volume musik"
                  >
                    −
                  </button>
                  <input
                    id="hub-music-volume-slider"
                    className="hub-music-slider"
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    defaultValue="25"
                    aria-label="Volume musik Hub World"
                  />
                  <button
                    id="btn-hub-music-up"
                    className="hub-music-step-btn"
                    type="button"
                    aria-label="Besarkan volume musik"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <button
              id="btn-toggle-hud"
              className="top-btn btn-toggle-hud"
              type="button"
              title="Sembunyikan Info HUD"
              aria-pressed="false"
            >
              <svg
                id="icon-hud-eye-open"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <svg
                id="icon-hud-eye-off"
                className="is-hidden"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                <path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                <line x1="2" y1="2" x2="22" y2="22" />
              </svg>
              <span className="top-btn-label" id="hud-toggle-label">
                HUD
              </span>
            </button>

            <button
              id="btn-reset-top"
              className="top-btn btn-reset"
              type="button"
              title="Reset Posisi Karakter"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              <span className="top-btn-label">RESET</span>
            </button>

            <button
              id="btn-fullscreen-top"
              className="top-btn btn-fullscreen"
              type="button"
              title="Mode Layar Penuh"
            >
              <svg
                id="icon-fs-enter"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
              </svg>
              <svg
                id="icon-fs-exit"
                className="is-hidden"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
              </svg>
              <span className="top-btn-label">PENUH</span>
            </button>

            <button
              id="btn-pause-top"
              className="top-btn btn-pause"
              type="button"
              title="Jeda Permainan"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4.5" height="16" rx="2" />
                <rect x="13.5" y="4" width="4.5" height="16" rx="2" />
              </svg>
              <span className="top-btn-label">PAUSE</span>
            </button>
          </div>
        </div>

        {/* BUILD 0.4D: HUD Sistem Inventaris Bibit & Air */}
        <div id="mq04d-inventory-hud" className="mq04d-inv-panel" aria-live="polite">
          <div className="mq04d-inv-header">
            <span className="mq04d-inv-title">INVENTARIS SUMBER DAYA</span>
            <span className="mq04d-inv-badge" id="mq04d-inv-stage-badge">
              AREA A AKTIF
            </span>
          </div>

          <div className="mq04d-inv-section">
            <div className="mq04d-row-top">
              <span>🌱 BIBIT POHON</span>
              <strong id="mq04d-seed-count">0/24</strong>
            </div>
            <div className="mq04d-row-sub" id="mq04d-packet-sub">
              <span>Paket dikumpulkan:</span>
              <span id="mq04d-packet-count">0/6</span>
            </div>
            <div className="mq04d-bar-track">
              <div className="mq04d-bar-fill mq04d-bar-seed-init" id="mq04d-seed-bar" />
            </div>
          </div>

          <div className="mq04d-inv-section">
            <div className="mq04d-row-top">
              <span>💧 AIR</span>
              <strong id="mq04d-water-count">15/18 liter</strong>
            </div>
            <div className="mq04d-row-sub water-sub" id="mq04d-water-sub">
              <span>Tambahan air:</span>
              <span id="mq04d-water-status">BELUM DIAMBIL</span>
            </div>
            <div className="mq04d-bar-track">
              <div className="mq04d-bar-fill water mq04d-bar-water-init" id="mq04d-water-bar" />
            </div>
          </div>

          <div className="mq04d-inv-section mq04e-planting-section" id="mq04e-planting-hud">
            <div className="mq04d-row-top">
              <span>🌳 PROGRES PENANAMAN</span>
              <strong id="mq04e-planting-count">0/6</strong>
            </div>
            <div className="mq04d-row-sub" id="mq04e-planting-sub">
              <span id="mq04e-planting-detail">Ditanami: 0/6 • Disiram: 0/6</span>
            </div>
            <div className="mq04d-bar-track">
              <div className="mq04d-bar-fill mq04e-bar-plant-init" id="mq04e-planting-bar" />
            </div>
          </div>

          <div className="mq04d-inv-section mq04f3-care-section" id="mq04f3-care-hud">
            <div className="mq04d-row-top">
              <span>🌿 TANAMAN DIRAWAT</span>
              <strong id="mq04f3-care-count">0/6</strong>
            </div>
            <div className="mq04d-row-sub" id="mq04f3-care-sub">
              <span id="mq04f3-care-detail">Disiram: 0/6 • Tumbuh: 0/6</span>
            </div>
            <div className="mq04d-bar-track">
              <div className="mq04d-bar-fill mq04f3-bar-care-init" id="mq04f3-care-bar" />
            </div>
          </div>

          <div className="mq04d-mission-box" id="mq04d-mission-box">
            <div className="mq04d-mission-heading">MISI PENYELAMAT HUTAN MERATUS</div>
            <div className="mq04d-goal-line" id="mq04d-goal-1">
              <span>•</span>
              <span id="mq04d-goal-1-text">TUJUAN 1: Kumpulkan enam paket bibit (0/6)</span>
            </div>
            <div className="mq04d-goal-line" id="mq04d-goal-2">
              <span>•</span>
              <span id="mq04d-goal-2-text">
                TUJUAN 2: Temukan tambahan 3 liter air (BELUM TERKUMPUL)
              </span>
            </div>
            <div className="mq04d-goal-line" id="mq04e-goal-3">
              <span>•</span>
              <span id="mq04e-goal-3-text">TUJUAN 3: Tanam 6 petak penanaman (0/6)</span>
            </div>
            <div className="mq04d-goal-line" id="mq04f3-goal-4">
              <span>•</span>
              <span id="mq04f3-goal-4-text">TUJUAN 4: Rawat &amp; tumbuhkan 6 tanaman (0/6)</span>
            </div>
            <div className="mq04d-next-step is-hidden" id="mq04d-next-step" />
          </div>
        </div>

        {/* Baris Bawah: SEMUA KONTROL UTAMA PID DI AREA KIRI BAWAH */}
        <div className="hud-bottom">
          <div className="pid-control-cluster" id="pid-controls">
            {/* 1. JOYSTICK */}
            <div className="joystick-wrapper">
              <div
                className="joystick-base"
                id="joystick-base"
                role="slider"
                aria-label="Joystick Gerak"
                aria-valuenow={0}
                aria-valuemin={-1}
                aria-valuemax={1}
              >
                <span className="joy-arrow up" />
                <span className="joy-arrow down" />
                <span className="joy-arrow left" />
                <span className="joy-arrow right" />
                <div className="joystick-knob" id="joystick-knob" />
              </div>
            </div>

            {/* 2. JUMP & 3. RUN ON/OFF */}
            <div className="action-buttons-row">
              <button
                id="btn-jump"
                className="pid-circle-btn btn-jump"
                type="button"
                aria-label="Lompat"
              >
                <svg
                  className="btn-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 19V5" />
                  <path d="M5 12l7-7 7 7" />
                </svg>
                <span className="btn-title">JUMP</span>
              </button>

              <button
                id="btn-run"
                className="pid-circle-btn btn-run"
                type="button"
                aria-label="Toggle Lari"
                aria-pressed="false"
              >
                <svg className="btn-icon" viewBox="0 0 24 24" fill="#ffffff">
                  <path d="M13 2L4.5 13.5H11L10 22L19.5 10.5H13L13 2Z" />
                </svg>
                <span className="run-state-badge" id="run-state-text">
                  RUN OFF
                </span>
              </button>
            </div>
          </div>

          {/* Kanan Bawah: Tombol INTERAKSI Portal & NPC serta Petunjuk Kamera */}
          <div className="hud-bottom-right">
            <button id="btn-interact" className="interact-btn" type="button" aria-label="Interaksi">
              <span className="interact-icon" aria-hidden="true">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#fef9c3"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                  <polyline points="10 17 15 12 10 7" />
                  <line x1="15" y1="12" x2="3" y2="12" />
                </svg>
              </span>
              <span className="interact-texts">
                <span className="interact-title" id="interact-title">
                  INTERAKSI
                </span>
                <span className="interact-sub" id="interact-sub">
                  Sentuh / Tekan [E]
                </span>
              </span>
            </button>

            <div className="camera-hint" id="camera-hint">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M8 12h8M12 8l4 4-4 4" />
              </svg>
              <span>Geser layar kanan untuk putar kamera</span>
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================
           LAYAR PEMBUKA (SPLASH SCREEN)
           ================================================================= */}
      <div id="splash-overlay" className={`overlay-screen${webglError ? ' hidden' : ''}`}>
        <div className="splash-card">
          <div className="hst-ribbon">
            <span>✦</span>
            <span>HARI JADI KABUPATEN HULU SUNGAI TENGAH • KALIMANTAN SELATAN</span>
            <span>✦</span>
          </div>
          <h1 className="splash-title">MURAKATA QUEST</h1>
          <div className="splash-subtitle">PETUALANGAN BUMI MURAKATA</div>
          <p className="splash-desc">
            Selamat datang di Hub World Bumi Murakata! Mulai petualangan dari Alun-Alun Murakata,
            jelajahi perkampungan Banua, seberangi sungai jernih, dan temukan empat Gerbang
            Petualangan di kaki Pegunungan Meratus.
          </p>
          <div className="mq04i-name-box">
            <label htmlFor="mq04i-player-name-input" className="mq04i-name-label">
              NAMA PEMAIN
            </label>
            <input
              id="mq04i-player-name-input"
              className="mq04i-name-input"
              type="text"
              maxLength={40}
              placeholder="Ketik namamu di sini (opsional)..."
              autoComplete="off"
            />
          </div>
          <button id="btn-start-game" className="primary-cta" type="button">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
            <span>MULAI PETUALANGAN</span>
          </button>
          <div className="feature-chips">
            <span className="chip">🏛️ Alun-Alun Murakata</span>
            <span className="chip">🚪 4 Gerbang Petualangan</span>
            <span className="chip">🕹️ Multi-Touch PID</span>
            <span className="chip">⌨️ WASD • SPACE • SHIFT</span>
          </div>
        </div>
        <div className="splash-dev-credit" aria-label="Identitas Pengembang">
          <div className="splash-dev-author">Dikembangkan oleh Ade Saputra</div>
          <div className="splash-dev-version">Versi 1.0</div>
        </div>
      </div>

      {/* =================================================================
           LAYAR PAUSE (MENU JEDA)
           ================================================================= */}
      <div id="pause-overlay" className="overlay-screen hidden">
        <div className="pause-card">
          <h2>PERMAINAN DIJEDA</h2>
          <div className="pause-sub">MURAKATA QUEST • PETUALANGAN BUMI MURAKATA</div>

          <div className="pause-actions">
            <button id="btn-resume" className="pause-btn p-resume full-width" type="button">
              ▶ LANJUTKAN PETUALANGAN
            </button>
            <button id="btn-reset-pause" className="pause-btn p-reset" type="button">
              ↺ RESET POSISI
            </button>
            <button id="btn-fullscreen-pause" className="pause-btn p-full" type="button">
              ⛶ LAYAR PENUH
            </button>
            <button id="btn-sound-toggle" className="pause-btn p-sound full-width" type="button">
              🔊 SUARA: AKTIF
            </button>
          </div>

          <div className="controls-guide">
            <div>
              <strong>Layar Sentuh PID (Kiri Bawah):</strong> Joystick untuk bergerak segala arah,
              tombol <strong>JUMP</strong> (Oranye) untuk melompat bersamaan, tombol{' '}
              <strong>RUN</strong> (Petir) sentuh sekali untuk ON (Hijau) / OFF (Abu-abu).
            </div>
            <div className="controls-guide-desktop">
              <strong>Keyboard Desktop:</strong> <strong>W A S D</strong> = Bergerak •{' '}
              <strong>SPACE</strong> = Melompat • <strong>SHIFT</strong> = Berlari •{' '}
              <strong>E</strong> = Interaksi • <strong>Geser Mouse</strong> = Putar Kamera.
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================
           OVERLAY TRANSISI PERPINDAHAN DUNIA
           ================================================================= */}
      <div id="world-transition-overlay" aria-live="polite">
        <div className="transition-box">
          <div className="transition-kicker">MURAKATA QUEST • PORTAL DUNIA</div>
          <h2 className="transition-title" id="transition-title">
            MERATUS ADVENTURE
          </h2>
          <p className="transition-sub" id="transition-sub">
            Memasuki Hutan &amp; Pegunungan Meratus...
          </p>
          <div className="transition-bar-track">
            <div className="transition-bar-fill" />
          </div>
        </div>
      </div>

      {/* =================================================================
           BUILD 0.4A: PANEL DIALOG NPC PENJAGA HUTAN
           ================================================================= */}
      <div
        id="mq04a-dialog-overlay"
        className="mq04a-dialog-overlay hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mq04a-npc-name"
      >
        <div className="mq04a-dialog-card" id="mq04a-dialog-card">
          <div className="mq04a-dialog-header">
            <div className="mq04a-npc-identity">
              <div className="mq04a-npc-avatar" aria-hidden="true">
                <svg width="38" height="38" viewBox="0 0 36 36" fill="none">
                  <rect x="6" y="7" width="24" height="4" rx="2" fill="#78350f" />
                  <rect x="10" y="3" width="16" height="5" rx="2" fill="#92400e" />
                  <rect x="10" y="11" width="16" height="12" rx="3" fill="#f5cba7" />
                  <rect x="13" y="15" width="2.5" height="3" rx="1" fill="#0f172a" />
                  <rect x="20.5" y="15" width="2.5" height="3" rx="1" fill="#0f172a" />
                  <rect x="15" y="20" width="6" height="1.8" rx="0.9" fill="#0f172a" />
                  <rect x="7" y="24" width="22" height="10" rx="3" fill="#166534" />
                  <circle cx="23" cy="28" r="2" fill="#facc15" />
                </svg>
              </div>
              <div className="mq04a-npc-meta">
                <h3 id="mq04a-npc-name">PENJAGA HUTAN</h3>
                <span className="mq04a-npc-role" id="mq04a-npc-role">PETUGAS KAWASAN MERATUS</span>
              </div>
            </div>
            <div className="mq04a-step-indicator" id="mq04a-dialog-step">
              DIALOG 1 / 4
            </div>
          </div>

          <div className="mq04a-dialog-body">
            <p className="mq04a-dialog-text" id="mq04a-dialog-text">
              Halo, selamat datang di kawasan Hutan Meratus!
            </p>
          </div>

          <div className="mq04a-dialog-actions">
            <button id="mq04a-btn-close" className="mq04a-btn mq04a-btn-close" type="button">
              TUTUP
            </button>
            <button
              id="mq04a-btn-later"
              className="mq04a-btn mq04a-btn-later is-hidden"
              type="button"
            >
              NANTI SAJA
            </button>
            <button
              id="mq04a-btn-accept"
              className="mq04a-btn mq04a-btn-accept is-hidden"
              type="button"
            >
              TERIMA MISI
            </button>
            <button
              id="mq04b-btn-dialog-start"
              className="mq04a-btn mq04a-btn-accept is-hidden"
              type="button"
            >
              MULAI TANTANGAN
            </button>
            <button
              id="mq04h-btn-dialog-status"
              className="mq04a-btn mq04a-btn-later"
              type="button"
            >
              STATUS LINGKUNGAN
            </button>
            <button
              id="mq04i-btn-dialog-result"
              className="mq04a-btn mq04a-btn-accept is-hidden"
              type="button"
            >
              🏆 HASIL PETUALANGAN
            </button>
            <button
              id="mq05d-btn-dialog-action"
              className="mq04a-btn mq04a-btn-accept is-hidden"
              type="button"
            >
              🛒 BUKA KIOS &amp; BELANJA
            </button>
            <button id="mq04a-btn-next" className="mq04a-btn mq04a-btn-next" type="button">
              LANJUT ▶
            </button>
          </div>
        </div>
      </div>

      {/* =================================================================
           BUILD 0.4B: PANEL TANTANGAN LITERASI DAN NUMERASI
           ================================================================= */}
      <div
        id="mq04b-challenge-overlay"
        className="mq04b-overlay hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mq04b-stage-title"
      >
        <div className="mq04b-card" id="mq04b-challenge-card">
          <div className="mq04b-header">
            <div className="mq04b-stage-pill" id="mq04b-stage-pill">
              <span id="mq04b-stage-title">TAHAP LITERASI • SOAL 1/3</span>
            </div>
            <div className="mq04b-progress-strip">
              <span className="mq04b-prog-badge">
                Literasi: <strong id="mq04b-prog-lit">0/3</strong>
              </span>
              <span className="mq04b-prog-badge">
                Numerasi: <strong id="mq04b-prog-num">0/3</strong>
              </span>
              <span className="mq04b-prog-badge">
                Total: <strong id="mq04b-prog-tot">0/6</strong>
              </span>
            </div>
          </div>

          <div id="mq04b-quiz-view">
            <div className="mq04b-ref-box" id="mq04b-ref-box">
              <div className="mq04b-ref-title" id="mq04b-ref-title">
                INFORMASI MISI HUTAN MERATUS
              </div>
              <p className="mq04b-ref-story" id="mq04b-ref-story" />
              <div className="mq04b-data-grid is-hidden" id="mq04b-data-grid">
                <div className="mq04b-data-item">
                  Bibit Tersedia<span>24 bibit</span>
                </div>
                <div className="mq04b-data-item">
                  Bibit Setiap Petak<span>4 bibit</span>
                </div>
                <div className="mq04b-data-item">
                  Air Setiap Petak<span>3 liter</span>
                </div>
                <div className="mq04b-data-item">
                  Persediaan Air<span>15 liter</span>
                </div>
              </div>
            </div>

            <div className="mq04b-question-box" id="mq04b-question-box">
              <h3 className="mq04b-question-text" id="mq04b-question-text" />
              <div className="mq04b-options-list" id="mq04b-options-list" />
            </div>

            <div className="mq04b-feedback" id="mq04b-feedback" aria-live="polite">
              <div className="mq04b-feedback-title" id="mq04b-feedback-title" />
              <div id="mq04b-feedback-body" />
            </div>

            <div className="mq04b-footer">
              <button id="mq04b-btn-close" className="mq04a-btn mq04a-btn-close" type="button">
                TUTUP
              </button>
              <button
                id="mq04b-btn-next"
                className="mq04a-btn mq04a-btn-accept is-hidden"
                type="button"
              >
                LANJUT ▶
              </button>
            </div>
          </div>

          <div id="mq04b-summary-view" className="is-hidden">
            <h2 className="mq04b-summary-title">
              HEBAT! TANTANGAN LITERASI DAN NUMERASI SELESAI
            </h2>

            <div className="mq04b-score-cards">
              <div className="mq04b-score-box">
                <div className="label">Literasi</div>
                <div className="value" id="mq04b-sum-lit">
                  3/3
                </div>
              </div>
              <div className="mq04b-score-box">
                <div className="label">Numerasi</div>
                <div className="value" id="mq04b-sum-num">
                  3/3
                </div>
              </div>
              <div className="mq04b-score-box">
                <div className="label">Total Tantangan</div>
                <div className="value" id="mq04b-sum-tot">
                  6/6
                </div>
              </div>
            </div>

            <div className="mq04b-ref-box">
              <div className="mq04b-ref-title">RINGKASAN HASIL BELAJAR</div>
              <ul className="mq04b-summary-list">
                <li>
                  <strong>Informasi yang Dipahami:</strong> Pos penjagaan memiliki 24 bibit pohon,
                  setiap petak membutuhkan 4 bibit dan 3 liter air, sementara persediaan air saat
                  ini 15 liter.
                </li>
                <li>
                  <strong>Operasi Matematika yang Digunakan:</strong> Pembagian (24 ÷ 4), Perkalian
                  (6 × 3), dan Pengurangan (18 − 15).
                </li>
                <li>
                  <strong>Hubungan Jumlah Bibit dengan Jumlah Petak:</strong> Dengan 24 bibit dan
                  kebutuhan 4 bibit per petak, kita dapat menanami <strong>6 petak</strong> (24 ÷ 4
                  = 6).
                </li>
                <li>
                  <strong>Hubungan Jumlah Petak dengan Kebutuhan Air:</strong> Untuk menanam 6 petak
                  dengan 3 liter air setiap petak, total air yang dibutuhkan adalah{' '}
                  <strong>18 liter</strong> (6 × 3 = 18).
                </li>
                <li>
                  <strong>Mengapa Persediaan Air Masih Kurang:</strong> Kebutuhan air sebanyak 18
                  liter lebih besar daripada persediaan 15 liter, sehingga masih diperlukan tambahan{' '}
                  <strong>3 liter air</strong> (18 − 15 = 3).
                </li>
              </ul>
            </div>

            <div className="mq04b-closing-banner">
              Sekarang kamu sudah mengetahui kebutuhan sumber daya untuk memulihkan hutan.
            </div>

            <div className="mq04b-footer">
              <button id="mq04b-btn-finish" className="mq04a-btn mq04a-btn-accept" type="button">
                SELESAI &amp; LANJUTKAN
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================
           BUILD 0.4C: PANEL PAPAN INFORMASI LOKASI (AREA A, B, C)
           ================================================================= */}
      <div
        id="mq04c-location-overlay"
        className="mq04c-overlay hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mq04c-loc-title"
      >
        <div className="mq04c-card">
          <div className="mq04c-loc-header">
            <span className="mq04c-loc-badge" id="mq04c-loc-badge">
              PAPAN INFORMASI LOKASI • AREA A
            </span>
            <span className="mq04b-prog-badge">
              Kunjungan Lokasi: <strong id="mq04c-loc-visit-count">0/3</strong>
            </span>
          </div>

          <h2 className="mq04c-loc-title" id="mq04c-loc-title">
            LEMBAH HIJAU
          </h2>

          <div className="mq04c-info-grid">
            <div className="mq04c-info-block">
              <div className="mq04c-info-label">INFORMASI KONDISI LOKASI</div>
              <div className="mq04c-info-value" id="mq04c-loc-info">
                Tanah subur, datar, dan dekat air.
              </div>
            </div>
            <div className="mq04c-info-block">
              <div className="mq04c-info-label">POTENSI LINGKUNGAN</div>
              <div className="mq04c-info-value" id="mq04c-loc-potential">
                Mendukung kegiatan penanaman.
              </div>
            </div>
          </div>

          <div className="mq04b-ref-box mq04c-ref-tight">
            <div className="mq04b-ref-title">STATUS KUNJUNGAN KETIGA LOKASI</div>
            <div className="mq04c-visit-strip">
              <div className="mq04c-visit-item" id="mq04c-visit-item-A">
                <span>AREA A</span>
                <span className="mq04c-visit-status" id="mq04c-visit-status-A">
                  BELUM DIKUNJUNGI
                </span>
              </div>
              <div className="mq04c-visit-item" id="mq04c-visit-item-B">
                <span>AREA B</span>
                <span className="mq04c-visit-status" id="mq04c-visit-status-B">
                  BELUM DIKUNJUNGI
                </span>
              </div>
              <div className="mq04c-visit-item" id="mq04c-visit-item-C">
                <span>AREA C</span>
                <span className="mq04c-visit-status" id="mq04c-visit-status-C">
                  BELUM DIKUNJUNGI
                </span>
              </div>
            </div>
          </div>

          <div className="mq04b-footer">
            <button id="mq04c-loc-btn-close" className="mq04a-btn mq04a-btn-accept" type="button">
              MENGERTI &amp; LANJUTKAN
            </button>
          </div>
        </div>
      </div>

      {/* =================================================================
           BUILD 0.4C: PANEL TANTANGAN BERPIKIR KRITIS & KEPUTUSAN AKHIR
           ================================================================= */}
      <div
        id="mq04c-decision-overlay"
        className="mq04c-overlay hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mq04c-dec-stage-title"
      >
        <div className="mq04c-card">
          <div className="mq04b-header">
            <div className="mq04b-stage-pill" id="mq04c-dec-stage-pill">
              <span id="mq04c-dec-stage-title">BERPIKIR KRITIS • PERTANYAAN 1/3</span>
            </div>
            <div className="mq04b-progress-strip">
              <span className="mq04b-prog-badge">
                Kunjungan: <strong id="mq04c-dec-prog-visit">3/3</strong>
              </span>
              <span className="mq04b-prog-badge">
                Pertanyaan: <strong id="mq04c-dec-prog-quiz">0/3</strong>
              </span>
              <span className="mq04b-prog-badge">
                Keputusan: <strong id="mq04c-dec-prog-final">BELUM SELESAI</strong>
              </span>
            </div>
          </div>

          {/* View 1: 3 Pertanyaan Berpikir Kritis */}
          <div id="mq04c-quiz-view">
            <div className="mq04b-question-box" id="mq04c-question-box">
              <h3 className="mq04b-question-text" id="mq04c-question-text" />
              <div className="mq04b-options-list" id="mq04c-options-list" />
            </div>

            <div className="mq04b-feedback" id="mq04c-quiz-feedback" aria-live="polite">
              <div className="mq04b-feedback-title" id="mq04c-quiz-feedback-title" />
              <div id="mq04c-quiz-feedback-body" />
            </div>

            <div className="mq04b-footer">
              <button id="mq04c-quiz-btn-close" className="mq04a-btn mq04a-btn-close" type="button">
                TUTUP
              </button>
              <button
                id="mq04c-quiz-btn-next"
                className="mq04a-btn mq04a-btn-accept is-hidden"
                type="button"
              >
                LANJUT ▶
              </button>
            </div>
          </div>

          {/* View 2: Pengambilan Keputusan Akhir */}
          <div id="mq04c-final-view" className="is-hidden">
            <div className="mq04c-decision-scenario" id="mq04c-final-scenario">
              {
                'Kamu telah mengunjungi ketiga lokasi dan mempelajari kondisi setiap area.\n\nSekarang Penjaga Hutan memintamu menentukan lokasi terbaik untuk kegiatan penanaman.\n\nLokasi mana yang akan kamu pilih?'
              }
            </div>

            <div className="mq04c-choice-cards">
              <button
                type="button"
                className="mq04c-choice-btn"
                id="mq04c-choose-A"
                data-area="A"
              >
                <span className="mq04c-choice-tag">AREA A</span>
                <span className="mq04c-choice-name">LEMBAH HIJAU</span>
                <span className="mq04c-choice-desc">
                  Tanah subur, permukaan datar, dekat sumber air &amp; vegetasi baik.
                </span>
              </button>
              <button
                type="button"
                className="mq04c-choice-btn"
                id="mq04c-choose-B"
                data-area="B"
              >
                <span className="mq04c-choice-tag">AREA B</span>
                <span className="mq04c-choice-name">LERENG MERATUS</span>
                <span className="mq04c-choice-desc">
                  Permukaan cukup curam, air mengalir cepat &amp; berisiko erosi.
                </span>
              </button>
              <button
                type="button"
                className="mq04c-choice-btn"
                id="mq04c-choose-C"
                data-area="C"
              >
                <span className="mq04c-choice-tag">AREA C</span>
                <span className="mq04c-choice-name">TANAH BERBATU</span>
                <span className="mq04c-choice-desc">
                  Banyak batu, tanah relatif kering &amp; ketersediaan air terbatas.
                </span>
              </button>
            </div>

            <div className="mq04b-feedback" id="mq04c-final-feedback" aria-live="polite">
              <div className="mq04b-feedback-title" id="mq04c-final-feedback-title" />
              <div id="mq04c-final-feedback-body" />
            </div>

            <div className="mq04b-footer">
              <button
                id="mq04c-final-btn-close"
                className="mq04a-btn mq04a-btn-close"
                type="button"
              >
                TUTUP
              </button>
              <button
                id="mq04c-final-btn-summary"
                className="mq04a-btn mq04a-btn-accept is-hidden"
                type="button"
              >
                LIHAT RINGKASAN ▶
              </button>
            </div>
          </div>

          {/* View 3: Penyelesaian BUILD 0.4C */}
          <div id="mq04c-summary-view" className="is-hidden">
            <h2 className="mq04b-summary-title">
              HEBAT! KAMU BERHASIL MENENTUKAN LOKASI PENANAMAN YANG TEPAT.
            </h2>

            <div className="mq04b-score-cards">
              <div className="mq04b-score-box">
                <div className="label">Kunjungan Lokasi</div>
                <div className="value">3/3</div>
              </div>
              <div className="mq04b-score-box">
                <div className="label">Berpikir Kritis</div>
                <div className="value">3/3</div>
              </div>
              <div className="mq04b-score-box">
                <div className="label">Lokasi Terpilih</div>
                <div className="value">AREA A</div>
              </div>
            </div>

            <div className="mq04b-ref-box">
              <div className="mq04b-ref-title">RINGKASAN PENGAMATAN &amp; KEPUTUSAN</div>
              <ul className="mq04b-summary-list">
                <li>
                  <strong>Tiga Lokasi yang Diamati:</strong> Area A (Lembah Hijau), Area B (Lereng
                  Meratus), dan Area C (Tanah Berbatu).
                </li>
                <li>
                  <strong>Kondisi Masing-Masing Lokasi:</strong> Lembah Hijau bertanah subur, datar,
                  dan dekat air; Lereng Meratus miring curam dan rawan erosi; Tanah Berbatu kering,
                  keras, dan terbatas air.
                </li>
                <li>
                  <strong>Alasan Memilih Lembah Hijau (Area A):</strong> Tanah yang subur, permukaan
                  yang datar, dan kedekatan dengan sumber air membuat bibit pohon dapat tumbuh
                  optimal tanpa risiko hanyut.
                </li>
                <li>
                  <strong>Risiko Lokasi Alternatif:</strong> Menanam langsung di Lereng Meratus
                  berisiko memicu erosi tanah karena aliran air lereng yang cepat, sedangkan Tanah
                  Berbatu memerlukan pengolahan tanah dan pengelolaan air khusus terlebih dahulu.
                </li>
              </ul>
            </div>

            <div className="mq04b-closing-banner">
              Keputusan Area A (Lembah Hijau) telah tersimpan untuk tahap pengumpulan sumber daya
              dan penanaman berikutnya!
            </div>

            <div className="mq04b-footer">
              <button
                id="mq04c-summary-btn-finish"
                className="mq04a-btn mq04a-btn-accept"
                type="button"
              >
                SELESAI &amp; LANJUTKAN
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================
           BUILD 0.4F-1: PANEL PEMERIKSAAN KONDISI TANAMAN
           ================================================================= */}
      <div
        id="mq04f1-plant-overlay"
        className="mq04c-overlay hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mq04f1-plant-title"
      >
        <div className="mq04c-card mq04f1-plant-card" id="mq04f1-plant-card">
          <div className="mq04c-loc-header">
            <span className="mq04c-loc-badge" id="mq04f1-plant-badge">
              PEMERIKSAAN TANAMAN • PLOT-01
            </span>
            <span className="mq04b-prog-badge">
              Nomor Tanaman: <strong id="mq04f1-plant-number">01 / 06</strong>
            </span>
          </div>

          <h2 className="mq04c-loc-title mq04f1-plant-title" id="mq04f1-plant-title">
            POHON 01
          </h2>
          <div className="mq04f1-plot-subtitle" id="mq04f1-plot-name">
            PETAK 1 • AREA A (LEMBAH HIJAU)
          </div>

          <div className="mq04c-info-grid">
            <div className="mq04c-info-block">
              <div className="mq04c-info-label">STATUS PENANAMAN</div>
              <div className="mq04c-info-value" id="mq04f1-plant-status">
                Belum ditanami (Kosong)
              </div>
            </div>
            <div className="mq04c-info-block">
              <div className="mq04c-info-label">KONDISI TANAMAN</div>
              <div className="mq04c-info-value" id="mq04f1-plant-condition">
                Petak tanah masih kosong
              </div>
            </div>
          </div>

          <div className="mq04f2-water-strip" id="mq04f2-water-strip">
            <div className="mq04c-info-block mq04f2-water-cell">
              <div className="mq04c-info-label">KEBUTUHAN AIR</div>
              <div className="mq04c-info-value mq04f2-cell-val" id="mq04f2-water-need-status">
                Belum perlu air
              </div>
            </div>
            <div className="mq04c-info-block mq04f2-water-cell">
              <div className="mq04c-info-label">AIR DIBUTUHKAN</div>
              <div className="mq04c-info-value mq04f2-cell-val" id="mq04f2-water-needed">
                0 liter
              </div>
            </div>
            <div className="mq04c-info-block mq04f2-water-cell">
              <div className="mq04c-info-label">AIR TERSEDIA</div>
              <div className="mq04c-info-value mq04f2-cell-val" id="mq04f2-water-available">
                15 liter
              </div>
            </div>
          </div>

          <div className="mq04b-ref-box mq04c-ref-tight">
            <div className="mq04b-ref-title">INFORMASI PERAWATAN &amp; TINDAKAN</div>
            <p className="mq04b-ref-story mq04f1-care-text" id="mq04f1-plant-care-info">
              Petak masih kosong dan belum ditanami.
            </p>
            <div className="mq04f2-action-hint" id="mq04f2-action-hint" />
          </div>

          {/* Slot aksi perawatan BUILD 0.4F-2 & 0.4F-3 */}
          <div id="mq04f1-care-actions-slot" className="mq04f1-care-slot is-hidden">
            <button
              id="mq04f2-btn-water"
              className="mq04a-btn mq04a-btn-next is-hidden"
              type="button"
            >
              💧 SIRAM TANAMAN (-2 LITER)
            </button>
            <button
              id="mq04f3-btn-grow"
              className="mq04a-btn mq04a-btn-accept is-hidden"
              type="button"
            >
              🌳 SELESAIKAN PERTUMBUHAN
            </button>
          </div>

          <div className="mq04b-footer">
            <button id="mq04f1-plant-btn-close" className="mq04a-btn mq04a-btn-close" type="button">
              TUTUP PANEL
            </button>
          </div>
        </div>
      </div>

      {/* =================================================================
           BUILD 0.4G-2: PANEL LITERASI, NUMERASI & PEMILAHAN SAMPAH
           ================================================================= */}
      <div
        id="mq04g-edu-overlay"
        className="mq04b-overlay hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mq04g-edu-stage-title"
      >
        <div className="mq04b-card" id="mq04g-edu-card">
          <div className="mq04b-header">
            <div className="mq04b-stage-pill" id="mq04g-edu-stage-pill">
              <span id="mq04g-edu-stage-title">MEMILAH SAMPAH • ITEM 1/5</span>
            </div>
            <div className="mq04b-progress-strip">
              <span className="mq04b-prog-badge">
                Pilah: <strong id="mq04g-prog-sort">0/5</strong>
              </span>
              <span className="mq04b-prog-badge">
                Literasi: <strong id="mq04g-prog-lit">0/3</strong>
              </span>
              <span className="mq04b-prog-badge">
                Numerasi: <strong id="mq04g-prog-num">0/4</strong>
              </span>
            </div>
          </div>

          <div id="mq04g-edu-quiz-view">
            <div className="mq04b-ref-box" id="mq04g-edu-ref-box">
              <div className="mq04b-ref-title" id="mq04g-edu-ref-title">
                OBJEK SAMPAH DARI SUNGAI MERATUS
              </div>
              <p className="mq04b-ref-story" id="mq04g-edu-ref-body" />
              <div className="mq04b-data-grid is-hidden" id="mq04g-edu-data-grid">
                <div className="mq04b-data-item">
                  Botol Plastik<span>2 buah</span>
                </div>
                <div className="mq04b-data-item">
                  Plastik Lainnya<span>2 buah</span>
                </div>
                <div className="mq04b-data-item">
                  Sampah Kertas<span>1 buah</span>
                </div>
                <div className="mq04b-data-item">
                  Sampah Organik<span>0 buah</span>
                </div>
              </div>
            </div>

            <div className="mq04b-question-box" id="mq04g-edu-question-box">
              <h3 className="mq04b-question-text" id="mq04g-edu-question-text" />
              <div className="mq04b-options-list" id="mq04g-edu-options-list" />
            </div>

            <div className="mq04b-feedback" id="mq04g-edu-feedback" aria-live="polite">
              <div className="mq04b-feedback-title" id="mq04g-edu-feedback-title" />
              <div id="mq04g-edu-feedback-body" />
            </div>

            <div className="mq04b-footer">
              <button id="mq04g-edu-btn-close" className="mq04a-btn mq04a-btn-close" type="button">
                TUTUP
              </button>
              <button
                id="mq04g-edu-btn-next"
                className="mq04a-btn mq04a-btn-accept is-hidden"
                type="button"
              >
                LANJUT ▶
              </button>
            </div>
          </div>

          <div id="mq04g-edu-summary-view" className="is-hidden">
            <h2 className="mq04b-summary-title">
              HEBAT! TANTANGAN LITERASI &amp; NUMERASI LINGKUNGAN SELESAI
            </h2>

            <div className="mq04b-score-cards">
              <div className="mq04b-score-box">
                <div className="label">Memilah Sampah</div>
                <div className="value" id="mq04g-sum-sort">
                  5/5
                </div>
              </div>
              <div className="mq04b-score-box">
                <div className="label">Literasi Lingkungan</div>
                <div className="value" id="mq04g-sum-lit">
                  3/3
                </div>
              </div>
              <div className="mq04b-score-box">
                <div className="label">Numerasi Lingkungan</div>
                <div className="value" id="mq04g-sum-num">
                  4/4
                </div>
              </div>
            </div>

            <div className="mq04b-closing-banner">
              Skor literasi dan numerasi lingkunganmu telah tersimpan! Lanjutkan ke kawasan hutan
              terganggu di barat laut Sungai Meratus untuk memulihkan habitat (Bagian G-3).
            </div>

            <div className="mq04b-footer">
              <button id="mq04g-edu-btn-finish" className="mq04a-btn mq04a-btn-accept" type="button">
                SELESAI &amp; LANJUTKAN
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================
           BUILD 0.4G-3: PANEL MEMULIHKAN HABITAT HUTAN MERATUS
           ================================================================= */}
      <div
        id="mq04g-habitat-overlay"
        className="mq04b-overlay hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mq04g-hab-stage-title"
      >
        <div className="mq04b-card" id="mq04g-habitat-card">
          <div className="mq04b-header">
            <div className="mq04b-stage-pill" id="mq04g-hab-stage-pill">
              <span id="mq04g-hab-stage-title">MEMULIHKAN HABITAT • IDENTIFIKASI</span>
            </div>
            <div className="mq04b-progress-strip">
              <span className="mq04b-prog-badge">
                Identifikasi: <strong id="mq04g-hab-prog-id">0/1</strong>
              </span>
              <span className="mq04b-prog-badge">
                Keputusan: <strong id="mq04g-hab-prog-dec">0/1</strong>
              </span>
            </div>
          </div>

          <div id="mq04g-hab-id-view">
            <div className="mq04b-ref-box">
              <div className="mq04b-ref-title">KONDISI KAWASAN HUTAN TERGANGGU</div>
              <p className="mq04b-ref-story">
                Sebagian kawasan hutan kehilangan pepohonan. Tanah menjadi lebih mudah terkikis
                ketika hujan. Beberapa satwa juga kehilangan tempat tinggal.
              </p>
            </div>

            <div className="mq04b-question-box">
              <h3 className="mq04b-question-text">
                Apa tindakan paling tepat untuk membantu memulihkan kawasan tersebut?
              </h3>
              <div className="mq04b-options-list" id="mq04g-hab-id-options">
                <button className="mq04b-option-btn" type="button" data-hab-id="A">
                  <span className="mq04b-opt-key">A</span>
                  <span>Membiarkan kawasan terbuka tanpa pohon.</span>
                </button>
                <button className="mq04b-option-btn" type="button" data-hab-id="B">
                  <span className="mq04b-opt-key">B</span>
                  <span>Menanam kembali vegetasi dan menjaga habitat.</span>
                </button>
                <button className="mq04b-option-btn" type="button" data-hab-id="C">
                  <span className="mq04b-opt-key">C</span>
                  <span>Membuka lahan lebih luas tanpa rencana.</span>
                </button>
                <button className="mq04b-option-btn" type="button" data-hab-id="D">
                  <span className="mq04b-opt-key">D</span>
                  <span>Membuang sampah di area kosong.</span>
                </button>
              </div>
            </div>

            <div className="mq04b-feedback" id="mq04g-hab-id-feedback" aria-live="polite">
              <div className="mq04b-feedback-title" id="mq04g-hab-id-fb-title" />
              <div id="mq04g-hab-id-fb-body" />
            </div>

            <div className="mq04b-footer">
              <button
                id="mq04g-hab-btn-close-1"
                className="mq04a-btn mq04a-btn-close"
                type="button"
              >
                TUTUP
              </button>
              <button
                id="mq04g-hab-btn-to-dec"
                className="mq04a-btn mq04a-btn-accept is-hidden"
                type="button"
              >
                LANJUT KE KEPUTUSAN ▶
              </button>
            </div>
          </div>

          <div id="mq04g-hab-dec-view" className="is-hidden">
            <div className="mq04b-ref-box">
              <div className="mq04b-ref-title">SITUASI MANUSIA DAN LINGKUNGAN MERATUS</div>
              <p className="mq04b-ref-story">
                Warga di sekitar tepi Hutan Meratus membutuhkan hasil hutan untuk kehidupan
                sehari-hari, sementara sebagian habitat satwa dan tanah di lereng sungai sedang
                mengalami kerusakan.
              </p>
            </div>

            <div className="mq04b-question-box">
              <h3 className="mq04b-question-text">
                Keputusan mana yang paling bijak untuk menjaga keseimbangan kebutuhan manusia dan
                kelestarian habitat?
              </h3>
              <div className="mq04b-options-list" id="mq04g-hab-dec-options">
                <button className="mq04b-option-btn" type="button" data-hab-dec="A">
                  <span className="mq04b-opt-key">A</span>
                  <span>
                    Memanfaatkan hasil hutan secukupnya secara terencana sambil menanam kembali
                    pohon dan melindungi habitat satwa.
                  </span>
                </button>
                <button className="mq04b-option-btn" type="button" data-hab-dec="B">
                  <span className="mq04b-opt-key">B</span>
                  <span>
                    Menebang seluruh pohon yang tersisa agar hasil kayu cepat didapat tanpa
                    penanaman ulang.
                  </span>
                </button>
                <button className="mq04b-option-btn" type="button" data-hab-dec="C">
                  <span className="mq04b-opt-key">C</span>
                  <span>
                    Membiarkan lahan terganggu tanpa pemulihan dan tanpa musyawarah bersama warga.
                  </span>
                </button>
              </div>
            </div>

            <div className="mq04b-feedback" id="mq04g-hab-dec-feedback" aria-live="polite">
              <div className="mq04b-feedback-title" id="mq04g-hab-dec-fb-title" />
              <div id="mq04g-hab-dec-fb-body" />
            </div>

            <div className="mq04b-footer">
              <button
                id="mq04g-hab-btn-close-2"
                className="mq04a-btn mq04a-btn-close"
                type="button"
              >
                TUTUP
              </button>
              <button
                id="mq04g-hab-btn-complete"
                className="mq04a-btn mq04a-btn-accept is-hidden"
                type="button"
              >
                SIMPAN KEPUTUSAN &amp; PULIHKAN HABITAT 🌿
              </button>
            </div>
          </div>

          <div id="mq04g-hab-summary-view" className="is-hidden">
            <h2 className="mq04b-summary-title">🌿 HABITAT HUTAN MERATUS MULAI PULIH!</h2>

            <div className="mq04b-closing-banner" id="mq04g-hab-sum-decision">
              Keputusanmu telah dicatat untuk kelanjutan petualangan Meratus. Vegetasi baru kini
              tumbuh melindungi tanah dan menjadi rumah yang aman bagi satwa.
            </div>

            <div className="mq04b-footer">
              <button
                id="mq04g-hab-btn-finish"
                className="mq04a-btn mq04a-btn-accept"
                type="button"
              >
                SELESAI &amp; LANJUTKAN
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================
           BUILD 0.4H: PANEL STATUS LINGKUNGAN MERATUS
           ================================================================= */}
      <div
        id="mq04h-status-overlay"
        className="mq04b-overlay hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mq04h-panel-title"
      >
        <div className="mq04b-card mq04h-card" id="mq04h-status-card">
          <div className="mq04b-header">
            <div className="mq04b-stage-pill" id="mq04h-title-pill">
              <span id="mq04h-panel-title">STATUS LINGKUNGAN MERATUS</span>
            </div>
            <div className="mq04h-status-badge is-rusak" id="mq04h-status-badge">
              RUSAK
            </div>
          </div>

          <div className="mq04h-total-box">
            <div className="mq04h-total-top">
              <span>Skor Pemulihan Lingkungan</span>
              <strong id="mq04h-total-score">0/100</strong>
            </div>
            <div className="mq04h-bar-track">
              <div className="mq04h-bar-fill is-rusak" id="mq04h-total-bar" />
            </div>
            <div className="mq04h-scale-row">
              <span>0–39: Rusak</span>
              <span>40–69: Mulai Pulih</span>
              <span>70–100: Pulih</span>
            </div>
          </div>

          <div className="mq04h-score-grid">
            <div className="mq04h-score-item">
              <div className="mq04h-item-label">🌱 Penanaman Pohon</div>
              <div className="mq04h-item-val" id="mq04h-score-planting">
                0/30
              </div>
              <div className="mq04h-item-sub" id="mq04h-sub-planting">
                0/6 petak ditanami
              </div>
            </div>
            <div className="mq04h-score-item">
              <div className="mq04h-item-label">💧 Perawatan Tanaman</div>
              <div className="mq04h-item-val" id="mq04h-score-care">
                0/30
              </div>
              <div className="mq04h-item-sub" id="mq04h-sub-care">
                0/6 tanaman tumbuh
              </div>
            </div>
            <div className="mq04h-score-item">
              <div className="mq04h-item-label">🧹 Kebersihan Sungai</div>
              <div className="mq04h-item-val" id="mq04h-score-river">
                0/20
              </div>
              <div className="mq04h-item-sub" id="mq04h-sub-river">
                Sampah: 0/5 • Pilah: 0/5
              </div>
            </div>
            <div className="mq04h-score-item">
              <div className="mq04h-item-label">📚 Pemahaman Lingkungan</div>
              <div className="mq04h-item-val" id="mq04h-score-understanding">
                0/20
              </div>
              <div className="mq04h-item-sub" id="mq04h-sub-understanding">
                Edukasi G-2 &amp; Habitat G-3
              </div>
            </div>
          </div>

          <div className="mq04b-closing-banner mq04h-message-box" id="mq04h-status-message">
            Kawasan Meratus masih membutuhkan bantuanmu. Mulailah menanam pohon, merawat tanaman,
            membersihkan sungai, dan memulihkan habitat!
          </div>

          <div className="mq04b-footer">
            <button id="mq04h-btn-close" className="mq04a-btn mq04a-btn-close" type="button">
              TUTUP PANEL
            </button>
          </div>
        </div>
      </div>

      {/* =================================================================
           BUILD 0.4I: LAYAR HASIL PERMAINAN, BADGE & REFLEKSI PEMBELAJARAN
           ================================================================= */}
      <div
        id="mq04i-result-overlay"
        className="mq04b-overlay hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mq04i-main-title"
      >
        <div className="mq04b-card mq04i-card" id="mq04i-result-card">
          {/* Subview 1: Layar Hasil Akhir Permainan */}
          <div id="mq04i-view-summary">
            <div className="mq04i-hero-header">
              <div className="mq04i-kicker">MURAKATA QUEST • PETUALANGAN BUMI MURAKATA</div>
              <h2 className="mq04i-main-title" id="mq04i-main-title">
                PETUALANGAN SELESAI!
              </h2>
              <div className="mq04i-player-row">
                <span className="mq04i-player-pill">
                  👤 Pemain: <strong id="mq04i-res-player-name">Petualang Murakata</strong>
                </span>
                <span className="mq04i-player-pill badge-pill">
                  🏅 Badge: <strong id="mq04i-res-badge-count">0/5</strong>
                </span>
              </div>
            </div>

            <div className="mq04h-total-box mq04i-total-box">
              <div className="mq04h-total-top">
                <span>Skor Akhir Petualangan</span>
                <strong id="mq04i-res-total-score">0/100</strong>
              </div>
              <div className="mq04h-bar-track">
                <div className="mq04h-bar-fill is-pulih" id="mq04i-res-total-bar" />
              </div>
            </div>

            <div className="mq04i-section-title">KOMPONEN PENILAIAN (MAKSIMUM 100 POIN)</div>
            <div className="mq04i-score-grid">
              <div className="mq04h-score-item">
                <div className="mq04h-item-label">📖 Literasi</div>
                <div className="mq04h-item-val" id="mq04i-score-literacy">
                  0/20
                </div>
                <div className="mq04h-item-sub" id="mq04i-sub-literacy">
                  0/6 soal tepat langsung
                </div>
              </div>
              <div className="mq04h-score-item">
                <div className="mq04h-item-label">🔢 Numerasi</div>
                <div className="mq04h-item-val" id="mq04i-score-numeracy">
                  0/20
                </div>
                <div className="mq04h-item-sub" id="mq04i-sub-numeracy">
                  0/7 soal tepat langsung
                </div>
              </div>
              <div className="mq04h-score-item">
                <div className="mq04h-item-label">🧠 Berpikir Kritis</div>
                <div className="mq04h-item-val" id="mq04i-score-critical">
                  0/20
                </div>
                <div className="mq04h-item-sub" id="mq04i-sub-critical">
                  Analisis &amp; keputusan tepat
                </div>
              </div>
              <div className="mq04h-score-item">
                <div className="mq04h-item-label">🌱 Penanaman &amp; Perawatan</div>
                <div className="mq04h-item-val" id="mq04i-score-planting">
                  0/20
                </div>
                <div className="mq04h-item-sub" id="mq04i-sub-planting">
                  Tanam: 0/6 • Tumbuh: 0/6
                </div>
              </div>
              <div className="mq04h-score-item mq04i-score-wide">
                <div className="mq04h-item-label">🌿 Kepedulian Lingkungan</div>
                <div className="mq04h-item-val" id="mq04i-score-envcare">
                  0/20
                </div>
                <div className="mq04h-item-sub" id="mq04i-sub-envcare">
                  Sungai: 0/5 • Pilah: 0/5 • Habitat: Belum
                </div>
              </div>
            </div>

            <div className="mq04i-two-col">
              <div className="mq04i-info-panel">
                <div className="mq04i-section-title">KONDISI LINGKUNGAN MERATUS</div>
                <div className="mq04i-env-row">
                  <span className="mq04h-status-badge is-pulih" id="mq04i-res-env-badge">
                    PULIH
                  </span>
                  <strong className="mq04i-env-score" id="mq04i-res-env-score">
                    0/100
                  </strong>
                </div>
                <p className="mq04i-env-msg" id="mq04i-res-env-msg">
                  Kondisi lingkungan Meratus terpantau berdasarkan tindakanmu.
                </p>

                <div className="mq04i-section-title mq04i-mt-sm">BADGE YANG DIPEROLEH</div>
                <div className="mq04i-badges-strip" id="mq04i-res-badges-strip" />
              </div>

              <div className="mq04i-info-panel">
                <div className="mq04i-section-title">RINGKASAN MISI SELESAI</div>
                <ul className="mq04i-missions-list" id="mq04i-res-missions-list" />
              </div>
            </div>

            <div className="mq04b-footer mq04i-footer">
              <button id="mq04i-btn-to-badges" className="mq04a-btn mq04a-btn-next" type="button">
                🏅 LIHAT BADGE
              </button>
              <button
                id="mq04i-btn-to-reflection"
                className="mq04a-btn mq04a-btn-later"
                type="button"
              >
                📝 REFLEKSI
              </button>
              <button id="mq04i-btn-back-game" className="mq04a-btn mq04a-btn-accept" type="button">
                ▶ KEMBALI KE PERMAINAN
              </button>
            </div>
          </div>

          {/* Subview 2: Koleksi 5 Badge Murakata */}
          <div id="mq04i-view-badges" className="is-hidden">
            <div className="mq04b-header">
              <div className="mq04b-stage-pill">
                <span>🏅 PENGHARGAAN &amp; BADGE MURAKATA</span>
              </div>
              <div className="mq04b-prog-badge">
                Diperoleh: <strong id="mq04i-badges-count-pill">0/5</strong>
              </div>
            </div>

            <div className="mq04i-badges-grid" id="mq04i-badges-grid" />

            <div className="mq04b-footer mq04i-footer">
              <button id="mq04i-btn-badges-back" className="mq04a-btn mq04a-btn-close" type="button">
                ⬅ KEMBALI KE HASIL
              </button>
              <button
                id="mq04i-btn-badges-reflection"
                className="mq04a-btn mq04a-btn-later"
                type="button"
              >
                📝 REFLEKSI
              </button>
              <button
                id="mq04i-btn-badges-game"
                className="mq04a-btn mq04a-btn-accept"
                type="button"
              >
                ▶ KEMBALI KE PERMAINAN
              </button>
            </div>
          </div>

          {/* Subview 3: Panel Refleksi Pembelajaran */}
          <div id="mq04i-view-reflection" className="is-hidden">
            <div className="mq04b-header">
              <div className="mq04b-stage-pill">
                <span>📝 REFLEKSI PEMBELAJARAN MERATUS</span>
              </div>
              <div className="mq04i-ref-status" id="mq04i-ref-status">
                BELUM DISIMPAN
              </div>
            </div>

            <p className="mq04i-ref-note">
              Pilih jawaban cepat yang tersedia atau tulis pendapatmu sendiri. Refleksi tersimpan
              pada data hasil permainan dan tidak mengubah skor akhir.
            </p>

            <div className="mq04i-ref-form">
              <div className="mq04i-ref-block">
                <label htmlFor="mq04i-ref-q1" className="mq04i-ref-question">
                  1. Apa pengetahuan baru yang kamu dapatkan tentang lingkungan Meratus?
                </label>
                <div className="mq04i-preset-chips" id="mq04i-ref-q1-presets" />
                <textarea
                  id="mq04i-ref-q1"
                  className="mq04i-ref-textarea"
                  rows={2}
                  maxLength={280}
                  placeholder="Ketik atau pilih jawaban pengetahuan barumu..."
                />
              </div>

              <div className="mq04i-ref-block">
                <label htmlFor="mq04i-ref-q2" className="mq04i-ref-question">
                  2. Tantangan apa yang paling sulit kamu selesaikan?
                </label>
                <div className="mq04i-preset-chips" id="mq04i-ref-q2-presets" />
                <textarea
                  id="mq04i-ref-q2"
                  className="mq04i-ref-textarea"
                  rows={2}
                  maxLength={280}
                  placeholder="Ketik atau pilih tantangan yang paling menantang..."
                />
              </div>

              <div className="mq04i-ref-block">
                <label htmlFor="mq04i-ref-q3" className="mq04i-ref-question">
                  3. Apa tindakan nyata yang bisa kamu lakukan untuk menjaga lingkungan di
                  sekitarmu?
                </label>
                <div className="mq04i-preset-chips" id="mq04i-ref-q3-presets" />
                <textarea
                  id="mq04i-ref-q3"
                  className="mq04i-ref-textarea"
                  rows={2}
                  maxLength={280}
                  placeholder="Ketik atau pilih tindakan nyata yang akan kamu lakukan..."
                />
              </div>
            </div>

            <div className="mq04b-footer mq04i-footer">
              <button id="mq04i-btn-ref-back" className="mq04a-btn mq04a-btn-close" type="button">
                ⬅ KEMBALI KE HASIL
              </button>
              <button
                id="mq04i-btn-save-reflection"
                className="mq04a-btn mq04a-btn-next"
                type="button"
              >
                💾 SIMPAN REFLEKSI
              </button>
              <button id="mq04i-btn-ref-game" className="mq04a-btn mq04a-btn-accept" type="button">
                ▶ KEMBALI KE PERMAINAN
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================
           BUILD 0.5D + 0.5E: MODAL SISTEM EKONOMI & MISI BELANJA PASAR MURAKATA
           ================================================================= */}
      <div
        id="mq05d-economy-overlay"
        className="mq04b-overlay hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mq05d-modal-title"
      >
        <div className="mq04b-card mq05d-economy-card" id="mq05d-economy-card">
          <div className="mq05d-modal-header">
            <div className="mq05d-modal-title-wrap">
              <div className="mq04b-stage-pill mq05d-stage-pill">
                <span id="mq05d-modal-title">🎯 MISI BELANJA CERDAS • Rp200.000</span>
              </div>
              <div className="mq05d-header-badges">
                <span className="mq05d-head-badge is-wallet">
                  💰 Saldo: <strong id="mq05d-modal-wallet">Rp200.000</strong>
                </span>
                <span className="mq05d-head-badge">
                  Progres: <strong id="mq05d-modal-progress">0/4 Lokasi</strong>
                </span>
              </div>
            </div>
            <button id="mq05d-btn-close" className="mq04a-btn mq04a-btn-close" type="button">
              ✕ TUTUP
            </button>
          </div>

          <div className="mq05d-tab-bar" role="tablist" aria-label="Menu Pasar Murakata">
            <button
              id="mq05d-tab-shop"
              className="mq05d-tab-btn is-hidden"
              type="button"
              role="tab"
            >
              🛒 KIOS &amp; KERANJANG
            </button>
            <button id="mq05d-tab-mission" className="mq05d-tab-btn" type="button" role="tab">
              🎯 MISI CERDAS
            </button>
            <button id="mq05d-tab-inventory" className="mq05d-tab-btn" type="button" role="tab">
              🎒 INVENTARIS PASAR
            </button>
            <button id="mq05d-tab-history" className="mq05d-tab-btn" type="button" role="tab">
              🧾 RIWAYAT
            </button>
            <button
              id="mq05d-tab-trading"
              className="mq05d-tab-btn is-hidden"
              type="button"
              role="tab"
            >
              🏪 KIOS PEDAGANG
            </button>
            <button
              id="mq05d-tab-distribution"
              className="mq05d-tab-btn is-hidden"
              type="button"
              role="tab"
            >
              🚚 DISTRIBUSI
            </button>
            <button
              id="mq05d-tab-cleanup"
              className="mq05d-tab-btn is-hidden"
              type="button"
              role="tab"
            >
              ♻️ PASAR BERSIH
            </button>
            <button
              id="mq05d-tab-result"
              className="mq05d-tab-btn is-hidden"
              type="button"
              role="tab"
            >
              🏆 HASIL &amp; EVALUASI
            </button>
          </div>

          <div id="mq05d-modal-body" className="mq05d-modal-body" />
        </div>
      </div>
    </div>
  );
}
