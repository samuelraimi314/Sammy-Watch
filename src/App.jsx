import React, { useState, useEffect } from "react";
import {
  Search,
  Heart,
  Moon,
  Sun,
  X,
  PlayCircle,
  Film,
  Sparkles,
} from "lucide-react";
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
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const TMDB_KEY = import.meta.env.VITE_TMDB_API_KEY;

  // Mouse tracking for gradient effect
  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // Parallax effect
  useEffect(() => {
    const handleScroll = () => {
      const hero = document.querySelector(".hero-bg");
      if (hero) hero.style.transform = `translateY(${window.scrollY * 0.3}px)`;
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Toggle dark mode
  useEffect(() => {
    document.body.classList.toggle("light-mode", !darkMode);
  }, [darkMode]);

  // Load watchlist
  useEffect(() => {
    const saved = localStorage.getItem("streamnow_watchlist");
    if (saved) setWatchlist(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem("streamnow_watchlist", JSON.stringify(watchlist));
  }, [watchlist]);

  // Fetch TMDB search results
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

  // Fetch streaming availability from backend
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
      {/* Animated gradient background */}
      <div
        className="hero-bg"
        style={{
          background: darkMode
            ? `radial-gradient(circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(139, 92, 246, 0.15), transparent 50%),
               radial-gradient(circle at 20% 80%, rgba(59, 130, 246, 0.1), transparent 40%),
               radial-gradient(circle at 80% 20%, rgba(236, 72, 153, 0.1), transparent 40%),
               #000`
            : `radial-gradient(circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(139, 92, 246, 0.08), transparent 50%),
               radial-gradient(circle at 20% 80%, rgba(59, 130, 246, 0.05), transparent 40%),
               radial-gradient(circle at 80% 20%, rgba(236, 72, 153, 0.05), transparent 40%),
               #fafafa`,
        }}
      />

      {/* Floating orbs */}
      <div className="orb orb-1" />
      <div className="orb orb-2" />

      <header>
        <div className="nav-bar">
          <h1 className="logo">
            <Film size={32} strokeWidth={2} />
            <span className="logo-text">Sammy Watch</span>
            <Sparkles size={20} className="sparkle" />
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
          <h2 className="hero-title">
            Discover Your Next
            <span className="gradient-text"> Favorite Movie</span>
          </h2>
          <p className="hero-subtitle">
            Find where to stream any movie or show, instantly
          </p>

          <div className="toggle-group">
            <button
              onClick={() => setShowWatchlist(false)}
              className={`toggle-button ${!showWatchlist ? "active" : ""}`}
            >
              <Search size={16} /> Search
            </button>
            <button
              onClick={() => setShowWatchlist(true)}
              className={`toggle-button ${showWatchlist ? "active" : ""}`}
            >
              <Heart size={16} /> Watchlist ({watchlist.length})
            </button>
          </div>
        </div>
      </header>

      <main>
        {!showWatchlist && (
          <div className="search-section">
            <div className="search-wrapper">
              <Search size={20} className="search-icon" />
              <input
                type="text"
                placeholder="Search for any movie or show..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="search-input"
              />
              <button onClick={handleSearch} className="search-button">
                Search
              </button>
            </div>
          </div>
        )}

        {loading && <p className="status-text">Loading...</p>}
        {error && <p className="status-text error">{error}</p>}

        <div className="results-list">
          {displayedResults.map((item, index) => (
            <div
              key={item.id}
              className="result-card"
              onClick={() => openModal(item)}
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className="card-image-wrapper">
                {item.poster ? (
                  <img src={item.poster} alt={item.title} className="card-image" />
                ) : (
                  <div className="no-poster">
                    <Film size={48} />
                  </div>
                )}
                <div className="card-overlay">
                  <PlayCircle size={48} className="play-icon" />
                </div>
              </div>
              <div className="card-content">
                <h3 className="card-title">{item.title}</h3>
                <p className="card-year">{item.year}</p>
              </div>
            </div>
          ))}
        </div>
      </main>

      {selectedItem && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>
              <X size={24} />
            </button>
            <div className="modal-body">
              <div className="modal-poster-wrapper">
                <img
                  src={selectedItem.poster}
                  alt={selectedItem.title}
                  className="modal-poster"
                />
              </div>
              <div className="modal-info">
                <h2 className="modal-title">{selectedItem.title}</h2>
                <p className="modal-year">{selectedItem.year}</p>
                <p className="modal-overview">
                  {selectedItem.overview || "No description available."}
                </p>

                <button
                  onClick={() => toggleWatchlist(selectedItem)}
                  className="watchlist-button"
                  style={{
                    background: isInWatchlist(selectedItem.id)
                      ? "linear-gradient(135deg, #ec4899, #ef4444)"
                      : "rgba(255, 255, 255, 0.1)",
                  }}
                >
                  <Heart
                    size={18}
                    fill={isInWatchlist(selectedItem.id) ? "#fff" : "none"}
                  />
                  {isInWatchlist(selectedItem.id)
                    ? "In Watchlist"
                    : "Add to Watchlist"}
                </button>

                <h3 className="where-to-watch">Where to Watch</h3>
                {availability[selectedItem.id]?.loading && (
                  <p className="loading-text">Loading availability...</p>
                )}
                {availability[selectedItem.id]?.data?.length > 0 ? (
                  <ul className="services-list">
                    {availability[selectedItem.id].data.map((service, idx) => (
                      <li key={idx} className="service-item">
                        <div className="service-info">
                          <strong className="service-name">{service.name}</strong>
                          <span className="service-price">
                            {service.price} · {service.type}
                          </span>
                        </div>
                        <a
                          href={service.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="watch-now-link"
                        >
                          <PlayCircle size={16} /> Watch
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="no-info">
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