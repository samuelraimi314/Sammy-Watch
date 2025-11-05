import React, { useState, useEffect } from "react";
import {
  Search,
  Heart,
  Moon,
  Sun,
  X,
  PlayCircle,
  Film,
} from "lucide-react"; // modern trending icons
import "./styles/App.css";

export default function App() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [availability, setAvailability] = useState({});
  const [watchlist, setWatchlist] = useState([]);
  const [showWatchlist, setShowWatchlist] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [darkMode, setDarkMode] = useState(true);
  const TMDB_KEY = import.meta.env.VITE_TMDB_API_KEY;

  // 🧩 Parallax effect
  useEffect(() => {
    const handleScroll = () => {
      const hero = document.querySelector(".hero-bg");
      if (hero) hero.style.transform = `translateY(${window.scrollY * 0.3}px)`;
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // 🌗 Toggle dark mode
  useEffect(() => {
    document.body.classList.toggle("light-mode", !darkMode);
  }, [darkMode]);

  // 🧠 Load watchlist
  useEffect(() => {
    const saved = localStorage.getItem("streamnow_watchlist");
    if (saved) setWatchlist(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem("streamnow_watchlist", JSON.stringify(watchlist));
  }, [watchlist]);

  // 🔍 Fetch TMDB search results
  async function handleSearch() {
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    setResults([]);

    try {
      const response = await fetch(
        `https://api.themoviedb.org/3/search/multi?api_key=${TMDB_KEY}&query=${encodeURIComponent(
          query
        )}&language=en-US&page=1&include_adult=false`
      );
      const data = await response.json();
      const cleaned = data.results
        .filter((item) => item.media_type === "movie" || item.media_type === "tv")
        .map((item) => ({
          id: item.id,
          media_type: item.media_type,
          title: item.title || item.name,
          overview: item.overview,
          year:
            item.release_date?.slice(0, 4) ||
            item.first_air_date?.slice(0, 4) ||
            "N/A",
          poster: item.poster_path
            ? `https://image.tmdb.org/t/p/w300${item.poster_path}`
            : null,
        }));
      setResults(cleaned);
    } catch {
      setError("Failed to fetch results.");
    } finally {
      setLoading(false);
    }
  }

  // 🎬 Fetch streaming availability from backend
  async function checkAvailability(id, title) {
    setAvailability((prev) => ({ ...prev, [id]: { loading: true } }));
    try {
      const response = await fetch(
        `http://localhost:5000/api/availability?title=${encodeURIComponent(title)}`
      );
      const data = await response.json();
      if (!data || !data.services || data.services.length === 0) {
        setAvailability((prev) => ({
          ...prev,
          [id]: { data: null, loading: false, error: "No streaming info found" },
        }));
        return;
      }
      const formatted = data.services.map((service) => ({
        name: service.name,
        type: service.type,
        price: service.price || "Included",
        link: service.link || "#",
      }));
      setAvailability((prev) => ({
        ...prev,
        [id]: { data: formatted, loading: false },
      }));
    } catch (err) {
      setAvailability((prev) => ({
        ...prev,
        [id]: { data: null, loading: false, error: "API request failed" },
      }));
    }
  }

  function toggleWatchlist(item) {
    setWatchlist((prev) => {
      const exists = prev.find((i) => i.id === item.id);
      return exists ? prev.filter((i) => i.id !== item.id) : [...prev, item];
    });
  }

  function isInWatchlist(id) {
    return watchlist.some((i) => i.id === id);
  }

  function openModal(item) {
    setSelectedItem(item);
    if (!availability[item.id]) checkAvailability(item.id, item.title);
  }

  function closeModal() {
    setSelectedItem(null);
  }

  const displayedResults = showWatchlist ? watchlist : results;

  return (
    <div className="app-container">
      <div className="hero-bg" />

      <header>
        <div className="nav-bar">
          <h1 className="logo">
            <Film size={32} strokeWidth={1.5} />
            <span>Sammy Watch</span>
          </h1>

          <div className="nav-actions">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="mode-toggle"
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun size={22} /> : <Moon size={22} />}
            </button>
          </div>
        </div>

        <div className="hero-content">
          <h2>Find and watch you top and trending movies</h2>
          <div className="toggle-group">
            <button
              onClick={() => setShowWatchlist(false)}
              className={!showWatchlist ? "active" : ""}
            >
              <Search size={16} /> Search
            </button>
            <button
              onClick={() => setShowWatchlist(true)}
              className={showWatchlist ? "active" : ""}
            >
              <Heart size={16} /> Watchlist ({watchlist.length})
            </button>
          </div>
        </div>
      </header>

      <main>
        {!showWatchlist && (
          <div className="search-section">
            <input
              type="text"
              placeholder="Search for a show or movie..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            />
            <button onClick={handleSearch}>
              <Search size={18} /> Search
            </button>
          </div>
        )}

        {loading && <p className="status-text">Loading...</p>}
        {error && <p className="status-text error">{error}</p>}

        <div className="results-list">
          {displayedResults.map((item) => (
            <div
              key={item.id}
              className="result-card"
              onClick={() => openModal(item)}
            >
              {item.poster ? (
                <img src={item.poster} alt={item.title} />
              ) : (
                <div className="no-poster">No Image</div>
              )}
              <h3>{item.title}</h3>
              <p>{item.year}</p>
            </div>
          ))}
        </div>
      </main>

      {selectedItem && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>
              <X size={22} />
            </button>
            <div className="modal-body">
              <img
                src={selectedItem.poster}
                alt={selectedItem.title}
                className="modal-poster"
              />
              <div className="modal-info">
                <h2>{selectedItem.title}</h2>
                <p>{selectedItem.overview || "No description available."}</p>

                <button
                  className="availability-btn"
                  onClick={() => toggleWatchlist(selectedItem)}
                  style={{
                    backgroundColor: isInWatchlist(selectedItem.id)
                      ? "#e63946"
                      : "#333",
                  }}
                >
                  {isInWatchlist(selectedItem.id)
                    ? "❤️ In Watchlist"
                    : "🤍 Add to Watchlist"}
                </button>

                <h3 style={{ marginTop: "1rem" }}>Where to Watch:</h3>
                {availability[selectedItem.id]?.loading && (
                  <p>Loading availability...</p>
                )}
                {availability[selectedItem.id]?.data?.length > 0 ? (
                  <ul>
                    {availability[selectedItem.id].data.map((service, idx) => (
                      <li key={idx}>
                        <strong>{service.name}</strong> – {service.price} (
                        {service.type}){" "}
                        <a
                          href={service.link}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <PlayCircle size={14} /> Watch Now
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    {availability[selectedItem.id]?.error ||
                      "No streaming info found"}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
