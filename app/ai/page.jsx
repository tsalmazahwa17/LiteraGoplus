"use client";

import { useEffect, useMemo, useState } from "react";
import BookCard from "@/components/BookCard";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";
import PageShell from "@/components/PageShell";
import SkeletonGrid from "@/components/SkeletonGrid";
import Toast from "@/components/Toast";
import {
  fetchAiInteractionsDb,
  fetchBooks,
  fetchLibraries,
  fetchWishlistIds,
  getSelectedLibraryDb,
  logAiInteractionDb
} from "@/lib/supabase-store";
import {
  clearLocalAiInteractions,
  getAiDeviceId,
  getLocalAiInteractions,
  recordLocalAiInteraction
} from "@/lib/ai-interactions";
import { generateSyntheticInteractions, runDeepLearningRecommendation } from "@/lib/ai-engine";

const initialForm = {
  topic: "generative ai untuk belajar data sains",
  goal: "Kuliah / Tugas",
  level: "Menengah",
  style: "Teknis dan aplikatif",
  type: "Semua",
  category: "Semua",
  notes: "Saya butuh buku yang membantu memahami AI, data, pemrograman, dan penerapannya."
};

const goals = ["Kuliah / Tugas", "Riset / Skripsi", "Upgrade Skill", "Hiburan", "Belajar Dasar"];
const levels = ["Pemula", "Menengah", "Lanjut"];
const styles = ["Ringan dan cepat dibaca", "Teknis dan aplikatif", "Akademik dan mendalam", "Praktis dan ringkas"];

function unique(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

function mergeInteractions(localEvents, dbEvents, syntheticEvents, useSynthetic) {
  const events = [...localEvents, ...dbEvents, ...(useSynthetic ? syntheticEvents : [])];
  const seen = new Set();
  return events.filter((event) => {
    const key = event.id || `${event.bookId}-${event.eventType}-${event.createdAt}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return Boolean(event.bookId);
  });
}

export default function AiRecommendationPage() {
  const [books, setBooks] = useState([]);
  const [library, setLibrary] = useState(null);
  const [libraries, setLibraries] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [training, setTraining] = useState(false);
  const [toast, setToast] = useState("");
  const [form, setForm] = useState(initialForm);
  const [localEvents, setLocalEvents] = useState([]);
  const [dbEvents, setDbEvents] = useState([]);
  const [useSynthetic, setUseSynthetic] = useState(true);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let mounted = true;

    async function loadPage() {
      const [bookRows, selectedLibrary, libraryRows, wishlistRows, dbInteractionRows] = await Promise.all([
        fetchBooks(),
        getSelectedLibraryDb(),
        fetchLibraries(),
        fetchWishlistIds(),
        fetchAiInteractionsDb()
      ]);

      if (!mounted) return;
      setBooks(bookRows);
      setLibrary(selectedLibrary || libraryRows[0] || null);
      setLibraries(libraryRows);
      setWishlistIds(wishlistRows);
      setDbEvents(dbInteractionRows);
      setLocalEvents(getLocalAiInteractions());
      setLoading(false);
    }

    loadPage();
    function refreshLocalEvents() {
      setLocalEvents(getLocalAiInteractions());
    }
    window.addEventListener("literago:ai-interaction", refreshLocalEvents);
    return () => {
      mounted = false;
      window.removeEventListener("literago:ai-interaction", refreshLocalEvents);
    };
  }, []);

  const categories = useMemo(() => unique(books.map((book) => book.category)), [books]);
  const types = useMemo(() => unique(books.map((book) => book.type)), [books]);
  const syntheticEvents = useMemo(() => generateSyntheticInteractions(books, 1200), [books]);
  const activeEvents = useMemo(
    () => mergeInteractions(localEvents, dbEvents, syntheticEvents, useSynthetic),
    [localEvents, dbEvents, syntheticEvents, useSynthetic]
  );

  function updateForm(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function showToast(message) {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  }

  async function handleTrain(event) {
    event.preventDefault();
    if (!books.length) {
      showToast("Data buku belum tersedia. Pastikan Supabase sudah berisi koleksi.");
      return;
    }

    setTraining(true);
    await new Promise((resolve) => setTimeout(resolve, 30));
    const output = runDeepLearningRecommendation({
      books,
      form,
      interactions: activeEvents,
      libraryId: library?.id || null,
      limit: 12
    });
    setResult(output);
    output.recommendations.slice(0, 6).forEach((item) => {
      recordLocalAiInteraction({ bookId: item.book.id, eventType: "ai_recommend", context: form, source: "ai-page" });
      logAiInteractionDb({ bookId: item.book.id, eventType: "ai_recommend", context: form, anonymousId: getAiDeviceId() });
    });
    setLocalEvents(getLocalAiInteractions());
    setTraining(false);
    showToast("Model neural selesai dilatih dan rekomendasi sudah dibuat.");
  }

  function handleResetEvents() {
    clearLocalAiInteractions();
    setLocalEvents([]);
    setResult(null);
    showToast("Histori interaksi lokal dihapus. Dataset Supabase tidak dihapus.");
  }

  if (loading) {
    return (
      <PageShell>
        <SkeletonGrid title="Menyiapkan AI rekomendasi" count={6} />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <section className="ai-hero">
        <div>
          <span className="kicker">Neural Recommendation System</span>
          <h1>AI Buku LiteraGo</h1>
          <p>
            Sistem ini membaca input user, mengubah koleksi buku menjadi vektor fitur, melatih neural network lokal, lalu membuat ranking rekomendasi berdasarkan kecocokan topik, kategori, stok, dan histori interaksi pengguna.
          </p>
        </div>
        <div className="ai-hero-card">
          <strong>Siap deploy ke Vercel</strong>
          <span>Tanpa Python server, tanpa TensorFlow backend, tanpa API AI berbayar.</span>
          <small>Perpustakaan aktif: {library?.name || libraries[0]?.name || "belum dipilih"}</small>
        </div>
      </section>

      <section className="ai-grid-layout">
        <form className="ai-panel" onSubmit={handleTrain}>
          <div className="section-header ai-panel-head">
            <h2>Input User</h2>
            <span>cold-start + behavior learning</span>
          </div>

          <label className="form-label">
            Topik / kebutuhan bacaan
            <input
              className="input"
              value={form.topic}
              onChange={(event) => updateForm("topic", event.target.value)}
              placeholder="Contoh: generative AI untuk data sains"
            />
          </label>

          <div className="ai-form-grid">
            <label className="form-label">
              Tujuan
              <select className="input" value={form.goal} onChange={(event) => updateForm("goal", event.target.value)}>
                {goals.map((goal) => <option key={goal}>{goal}</option>)}
              </select>
            </label>
            <label className="form-label">
              Level
              <select className="input" value={form.level} onChange={(event) => updateForm("level", event.target.value)}>
                {levels.map((level) => <option key={level}>{level}</option>)}
              </select>
            </label>
            <label className="form-label">
              Gaya bacaan
              <select className="input" value={form.style} onChange={(event) => updateForm("style", event.target.value)}>
                {styles.map((style) => <option key={style}>{style}</option>)}
              </select>
            </label>
            <label className="form-label">
              Tipe koleksi
              <select className="input" value={form.type} onChange={(event) => updateForm("type", event.target.value)}>
                <option>Semua</option>
                {types.map((type) => <option key={type}>{type}</option>)}
              </select>
            </label>
            <label className="form-label">
              Kategori
              <select className="input" value={form.category} onChange={(event) => updateForm("category", event.target.value)}>
                <option>Semua</option>
                {categories.map((category) => <option key={category}>{category}</option>)}
              </select>
            </label>
          </div>

          <label className="form-label">
            Catatan tambahan
            <textarea
              className="input ai-textarea"
              value={form.notes}
              onChange={(event) => updateForm("notes", event.target.value)}
              placeholder="Contoh: saya butuh buku yang aplikatif, tidak terlalu berat, dan relevan untuk tugas kuliah."
            />
          </label>

          <label className="ai-check-row">
            <input type="checkbox" checked={useSynthetic} onChange={(event) => setUseSynthetic(event.target.checked)} />
            <span>Aktifkan dataset cold-start 1.200 interaksi terkontrol dari katalog agar model tetap bisa dilatih walau histori user belum banyak.</span>
          </label>

          <div className="hero-actions">
            <button className="primary-btn" type="submit" disabled={training}>
              <Icon name="sparkles" size={16} /> {training ? "Melatih model..." : "Latih Model & Rekomendasikan"}
            </button>
            <button className="secondary-btn" type="button" onClick={handleResetEvents}>Reset Histori Lokal</button>
          </div>
        </form>

        <aside className="ai-panel ai-metrics-panel">
          <div className="section-header ai-panel-head">
            <h2>Dataset & Evaluasi</h2>
            <span>live metrics</span>
          </div>
          <div className="ai-metric-grid">
            <div className="stat-card"><strong>{books.length}</strong><span>Koleksi buku</span></div>
            <div className="stat-card"><strong>{activeEvents.length}</strong><span>Total event aktif</span></div>
            <div className="stat-card"><strong>{localEvents.length}</strong><span>Event lokal</span></div>
            <div className="stat-card"><strong>{dbEvents.length}</strong><span>Event Supabase</span></div>
            <div className="stat-card"><strong>{result?.metrics?.sampleCount || 0}</strong><span>Training sample</span></div>
            <div className="stat-card"><strong>{result?.metrics?.inputFeatures || 0}</strong><span>Input features</span></div>
            <div className="stat-card"><strong>{result?.metrics?.finalLoss ?? "-"}</strong><span>Final loss</span></div>
            <div className="stat-card"><strong>{result ? `${Math.round((result.metrics.finalAccuracy || 0) * 100)}%` : "-"}</strong><span>Accuracy</span></div>
          </div>

          {result?.trainingHistory?.length ? (
            <div className="ai-history-table">
              <strong>Training log</strong>
              <table>
                <thead><tr><th>Epoch</th><th>Loss</th><th>Acc</th></tr></thead>
                <tbody>
                  {result.trainingHistory.slice(-6).map((row) => (
                    <tr key={row.epoch}><td>{row.epoch}</td><td>{row.loss}</td><td>{Math.round(row.accuracy * 100)}%</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="ai-note">Klik tombol latih model untuk menampilkan loss, accuracy, dan jumlah sampel training.</p>
          )}
        </aside>
      </section>

      <section className="section-block">
        <div className="section-header">
          <h2>Hasil Rekomendasi AI</h2>
          <span>{result?.recommendations?.length || 0} item</span>
        </div>

        {result?.recommendations?.length ? (
          <div className="book-grid">
            {result.recommendations.map((item) => (
              <div className="ai-result-card" key={item.book.id}>
                <div className="ai-score-row">
                  <strong>{Math.round(item.score * 100)}%</strong>
                  <span>{item.reason}</span>
                </div>
                <BookCard
                  book={item.book}
                  library={library}
                  liked={wishlistIds.includes(item.book.id)}
                  onWishlistChange={setWishlistIds}
                  onToast={showToast}
                />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Icon name="sparkles" size={24} />}
            title="Belum ada rekomendasi"
            description="Isi kebutuhan bacaan, lalu jalankan training model. Hasilnya akan muncul sebagai ranking buku yang bisa langsung ditambahkan ke wishlist atau keranjang."
            actionHref="/kategori"
            actionLabel="Lihat koleksi dulu"
          />
        )}
      </section>

      <section className="ai-explain section-block">
        <h2 className="section-title">Kenapa ini bukan sekadar filter biasa?</h2>
        <p>
          Filter biasa hanya mencocokkan kategori atau kata kunci. Fitur ini membangun dataset dari katalog dan interaksi, mengubah data menjadi vektor numerik, melatih multilayer perceptron, lalu menghasilkan skor probabilitas untuk setiap buku. Jadi alurnya jelas: input user → feature extraction → training dataset → neural network → ranking rekomendasi → feedback loop.
        </p>
      </section>

      <Toast message={toast} />
    </PageShell>
  );
}
